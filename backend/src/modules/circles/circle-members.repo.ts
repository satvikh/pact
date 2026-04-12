import { supabase } from "../../lib/supabase.js";
import type { CircleRole, DbCircleMember } from "./circles.types.js";

const circleMemberColumns =
  "id,circle_id,user_id,role,has_deposited,deposited_at,created_at";

type CreateCircleMemberInput = {
  circleId: string;
  userId: string;
  role: CircleRole;
};

export const createCircleMembers = async (
  members: CreateCircleMemberInput[],
): Promise<DbCircleMember[]> => {
  const { data, error } = await supabase
    .from("circle_members")
    .insert(
      members.map((member) => ({
        circle_id: member.circleId,
        user_id: member.userId,
        role: member.role,
      })),
    )
    .select(circleMemberColumns);

  if (error) {
    throw error;
  }

  return (data ?? []) as DbCircleMember[];
};

export const createCircleMember = async (
  member: CreateCircleMemberInput,
): Promise<DbCircleMember> => {
  const { data, error } = await supabase
    .from("circle_members")
    .insert({
      circle_id: member.circleId,
      user_id: member.userId,
      role: member.role,
    })
    .select(circleMemberColumns)
    .single();

  if (error) {
    throw error;
  }

  return data as DbCircleMember;
};

export const findCircleMembersByCircleId = async (
  circleId: string,
): Promise<DbCircleMember[]> => {
  const { data, error } = await supabase
    .from("circle_members")
    .select(circleMemberColumns)
    .eq("circle_id", circleId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as DbCircleMember[];
};

export const findCircleMemberByCircleIdAndUserId = async (
  circleId: string,
  userId: string,
): Promise<DbCircleMember | null> => {
  const { data, error } = await supabase
    .from("circle_members")
    .select(circleMemberColumns)
    .eq("circle_id", circleId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as DbCircleMember | null;
};

export const findCircleMembersByCircleIds = async (
  circleIds: string[],
): Promise<DbCircleMember[]> => {
  if (circleIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("circle_members")
    .select(circleMemberColumns)
    .in("circle_id", circleIds)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as DbCircleMember[];
};

export const findCircleIdsByUserId = async (userId: string): Promise<string[]> => {
  const { data, error } = await supabase
    .from("circle_members")
    .select("circle_id")
    .eq("user_id", userId);

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) => row.circle_id as string);
};
