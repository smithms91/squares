export type PoolStatus = "open" | "locked" | "completed";

export interface PayoutRules {
  q1?: number;
  q2?: number;
  q3?: number;
  halftime?: number;
  final?: number;
}

export interface Pool {
  id: string;
  slug: string;
  creator_id: string;
  name: string;
  description: string | null;
  event: string;
  buy_in_suggestion: number;
  payout_rules: PayoutRules;
  status: PoolStatus;
  numbers_row: number[] | null;
  numbers_col: number[] | null;
  created_at: string;
  updated_at: string;
}

export interface PoolClaim {
  id: string;
  pool_id: string;
  user_id: string;
  position_x: number;
  position_y: number;
  display_name: string;
  is_paid: boolean;
  claimed_at: string;
}

export type PoolInsert = Omit<Pool, "id" | "created_at" | "updated_at"> & {
  id?: string;
  created_at?: string;
  updated_at?: string;
};

export type PoolClaimInsert = Omit<PoolClaim, "id" | "claimed_at"> & {
  id?: string;
  claimed_at?: string;
};
