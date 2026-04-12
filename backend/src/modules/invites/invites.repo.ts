import { supabase } from "../../lib/supabase.js";
import { schemaNotReady } from "../../lib/errors.js";
import type { DbCircle, InvitedCircleRole } from "../circles/circles.types.js";
import type { DbUser } from "../users/users.types.js";
import type { CircleInviteStatus, DbCircleInvite } from "./invites.types.js";

const inviteColumns =
  "id,circle_id,inviter_user_id,invite_code,role,status,invitee_user_id,created_at,accepted_at";

const isMissingInviteSchema = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "PGRST205" &&
  "message" in error &&
  typeof (error as { message?: unknown }).message === "string" &&
  ((error as { message: string }).message.includes("circle_invites") ||
    (error as { message: string }).message.includes("circle_invite_acceptances"));

const throwInviteSchemaError = (error: unknown): never => {
  if (isMissingInviteSchema(error)) {
    throw schemaNotReady("Circle invite tables are not set up in this Supabase database yet", {
      migrations: [
        "supabase/migrations/20260412010000_create_circle_invites.sql",
        "supabase/migrations/20260412120000_add_circle_pacts.sql",
      ],
    });
  }

  throw error;
};

type CreateCircleInviteInput = {
  circleId: string;
  inviterUserId: string;
  inviteCode: string;
  role: InvitedCircleRole;
};

export type CircleInviteWithPreview = DbCircleInvite & {
  circles: Pick<DbCircle, "id" | "title" | "description"> | null;
  users: Pick<DbUser, "id" | "name"> | null;
};

export const createCircleInvite = async (
  input: CreateCircleInviteInput,
): Promise<DbCircleInvite> => {
  const { data, error } = await supabase
    .from("circle_invites")
    .insert({
      circle_id: input.circleId,
      inviter_user_id: input.inviterUserId,
      invite_code: input.inviteCode,
      role: input.role,
      status: "pending" satisfies CircleInviteStatus,
    })
    .select(inviteColumns)
    .single();

  if (error) {
    throwInviteSchemaError(error);
  }

  return data as DbCircleInvite;
};

export const findCircleInviteByCode = async (
  inviteCode: string,
): Promise<DbCircleInvite | null> => {
  const { data, error } = await supabase
    .from("circle_invites")
    .select(inviteColumns)
    .eq("invite_code", inviteCode)
    .maybeSingle();

  if (error) {
    throwInviteSchemaError(error);
  }

  return data as DbCircleInvite | null;
};

export const findPendingCircleInvite = async (input: {
  circleId: string;
  role: InvitedCircleRole;
}): Promise<DbCircleInvite | null> => {
  const { data, error } = await supabase
    .from("circle_invites")
    .select(inviteColumns)
    .eq("circle_id", input.circleId)
    .eq("role", input.role)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throwInviteSchemaError(error);
  }

  return data as DbCircleInvite | null;
};

export const findCircleInvitePreviewByCode = async (
  inviteCode: string,
): Promise<CircleInviteWithPreview | null> => {
  const { data, error } = await supabase
    .from("circle_invites")
    .select(`${inviteColumns},circles(id,title,description),users!circle_invites_inviter_user_id_fkey(id,name)`)
    .eq("invite_code", inviteCode)
    .maybeSingle();

  if (error) {
    throwInviteSchemaError(error);
  }

  return data as CircleInviteWithPreview | null;
};

export const acceptCircleInvite = async (
  inviteId: string,
  inviteeUserId: string,
): Promise<DbCircleInvite | null> => {
  const { data, error } = await supabase
    .from("circle_invites")
    .update({
      status: "accepted" satisfies CircleInviteStatus,
      invitee_user_id: inviteeUserId,
      accepted_at: new Date().toISOString(),
    })
    .eq("id", inviteId)
    .eq("status", "pending")
    .select(inviteColumns)
    .maybeSingle();

  if (error) {
    throwInviteSchemaError(error);
  }

  return data as DbCircleInvite | null;
};

export const createCircleInviteAcceptance = async (input: {
  inviteId: string;
  circleId: string;
  userId: string;
}): Promise<void> => {
  const { error } = await supabase.from("circle_invite_acceptances").insert({
    invite_id: input.inviteId,
    circle_id: input.circleId,
    user_id: input.userId,
  });

  if (error) {
    throwInviteSchemaError(error);
  }
};
