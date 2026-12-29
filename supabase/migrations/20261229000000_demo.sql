-- Only Fastify (service_role) talks to these tables. Clients use Supabase Auth.
do $$
declare t text;
begin
  foreach t in array array['users','wallets','circles','circle_members','circle_invites',
    'circle_invite_acceptances','circle_wallets','commitments','commitment_validators',
    'proof_submissions','votes','demo_wallet_balances','demo_escrows']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to service_role',t);
  end loop;
end $$;

update storage.buckets set public=false where id='proof-evidence';
create unique index one_user_wallet on wallets(user_id);
create unique index one_pact_escrow on demo_escrows(commitment_id);
alter table commitments
  add column request_key text,
  add column pending text check (pending in ('lock','won','cancelled')),
  add column signed_tx jsonb,
  add column lock_signature text,
  add column refund_signature text,
  add unique (creator_id,request_key);
create index pact_due on commitments(deadline) where status in ('awaiting_proof','awaiting_votes');

create function join_circle(inv uuid, actor uuid) returns void language plpgsql as $$
declare i circle_invites;
begin
  select * into strict i from circle_invites where id=inv and status='pending' and inviter_user_id<>actor for update;
  perform 1 from circles where id=i.circle_id for update;
  if (select count(*) from circle_members where circle_id=i.circle_id)>=24 then
    raise exception 'Circle is full';
  end if;
  insert into circle_members(circle_id,user_id,role) values(i.circle_id,actor,i.role);
  insert into circle_invite_acceptances(invite_id,circle_id,user_id) values(inv,i.circle_id,actor);
end $$;

-- All actions serialize on one row. SPL receipts are accepted only for the
-- exact signed transaction persisted before broadcast. A loss stays in vault.
create function pact_action(pid uuid, action text, actor uuid default null, args jsonb default '{}')
returns void language plpgsql as $$
declare
  c commitments;
  e demo_escrows;
  outcome text;
  approvals int;
  rejects int;
  total int;
  ts timestamptz;
  addr text;
begin
  select * into strict c from commitments where id=pid for update;
  ts := clock_timestamp();
  if action='finish' then
    if c.pending is null or c.signed_tx->>'signature' is distinct from args->>'signature'
       or args->>'signature' is null then return; end if;
    if c.pending<>'lock' then outcome:=c.pending; end if;
  elsif c.pending is not null or c.status in ('won','lost','cancelled') then
    if action='tick' then return; end if;
    raise exception 'This pact is closed or awaiting transfer';
  elsif action='start' then
    if c.status<>'active' or c.deadline<=ts then raise exception 'Invalid deadline or state'; end if;
    if c.escrow_mode='spl_token' then
      update commitments set pending='lock' where id=pid;
      return;
    end if;
  elsif action in ('cancel','edit','proof') then
    if c.creator_id is distinct from actor or c.status<>'awaiting_proof' or ts>=c.deadline then
      raise exception 'Proof period closed';
    end if;
    if action='cancel' then outcome:='cancelled';
    elsif action='edit' then
      if (args->>'deadline')::timestamptz<=ts then raise exception 'Invalid deadline'; end if;
      update commitments set title=args->>'title', description=args->>'description',
        deadline=(args->>'deadline')::timestamptz,updated_at=ts where id=pid;
      return;
    else
      insert into proof_submissions(commitment_id,image_url,note,submitted_at)
        values(pid,args->>'imageUrl',args->>'note',ts);
      update commitments set status='awaiting_votes',updated_at=ts where id=pid;
      return;
    end if;
  elsif action in ('tick','vote') then
    if action='vote' then
      if c.status<>'awaiting_votes' or ts>=c.deadline+interval '24 hours'
         or not exists(select from commitment_validators where commitment_id=pid and validator_id=actor)
      then raise exception 'Voting unavailable'; end if;
      insert into votes(commitment_id,validator_id,decision,voted_at) values(pid,actor,args->>'decision',ts);
    end if;
    if c.status='awaiting_proof' and ts>=c.deadline then outcome:='lost';
    elsif c.status='awaiting_votes' then
      select count(*) into total from commitment_validators where commitment_id=pid;
      select count(*) filter(where decision='approve'),count(*) filter(where decision='reject')
        into approvals,rejects from votes where commitment_id=pid;
      if approvals*2>total then outcome:='won';
      elsif rejects*2>total or approvals+rejects=total then outcome:='lost';
      elsif ts>=c.deadline+interval '24 hours' then outcome:='cancelled';
      end if;
    end if;
    if outcome is null then return; end if;
  else raise exception 'Unknown pact action';
  end if;

  if outcome is null then
    select public_key into strict addr from wallets where user_id=c.creator_id;
    if c.escrow_mode='mocked' then
      update demo_wallet_balances set amount=amount-c.stake_amount,updated_at=ts
        where wallet_address=addr and amount>=c.stake_amount;
      if not found then raise exception 'Insufficient demo token balance'; end if;
    end if;
    insert into demo_escrows(commitment_id,circle_id,wallet_address,amount,token_symbol,token_mint_address,environment,mode,status)
      values(pid,c.circle_id,addr,c.stake_amount,c.token_symbol,c.token_mint_address,c.environment,c.escrow_mode,'locked')
      returning * into e;
    update commitments set escrow_reference=e.id::text,status='awaiting_proof',
      -- The creator could not submit while a delayed lock was pending.
      pending=case when ts>=c.deadline then 'cancelled' end,
      signed_tx=null,lock_signature=args->>'signature',updated_at=ts where id=pid;
    return;
  end if;

  select * into strict e from demo_escrows where commitment_id=pid and status='locked' for update;
  if outcome<>'lost' then
    if e.mode='mocked' then
      update demo_wallet_balances set amount=amount+e.amount,updated_at=ts where wallet_address=e.wallet_address;
      if not found then raise exception 'Missing demo balance'; end if;
    elsif action<>'finish' then
      update commitments set pending=outcome,updated_at=ts where id=pid;
      return;
    end if;
  end if;
  update demo_escrows set status=case when outcome='lost' then 'forfeited' else 'released' end,
    updated_at=ts where id=e.id;
  update commitments set status=outcome,pending=null,signed_tx=null,refund_signature=args->>'signature',
    updated_at=ts where id=pid;
end $$;

create function start_pact(payload jsonb, mode text, dedupe text) returns uuid language plpgsql as $$
declare pid uuid;
begin
  insert into commitments(creator_id,circle_id,title,description,stake_amount,token_symbol,token_mint_address,
    environment,deadline,proof_type,status,escrow_mode,resolution_rule,request_key)
  values ((payload->>'creatorId')::uuid,(payload->>'circleId')::uuid,payload->>'title',payload->>'description',
    (payload->>'stakeAmount')::numeric,payload->>'tokenSymbol',payload->>'tokenMintAddress',payload->>'environment',
    (payload->>'deadline')::timestamptz,'screenshot','active',mode,'majority_approval',dedupe)
  on conflict(creator_id,request_key) do nothing returning id into pid;
  if pid is null then
    select id into strict pid from commitments where creator_id=(payload->>'creatorId')::uuid and request_key=dedupe;
    return pid;
  end if;
  insert into commitment_validators(commitment_id,validator_id)
    select pid,value::uuid from jsonb_array_elements_text(payload->'validatorIds');
  perform pact_action(pid,'start');
  return pid;
end $$;

revoke execute on function start_pact,pact_action,join_circle from public,anon,authenticated;
grant execute on function start_pact,pact_action,join_circle to service_role;
