import { create } from 'zustand';

export interface BranchSummary {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  isDefault: boolean;
}

interface BranchState {
  branches: BranchSummary[];
  activeBranch: BranchSummary | null;
  setBranches: (branches: BranchSummary[]) => void;
  setActiveBranch: (branch: BranchSummary | null) => void;
  clearBranch: () => void;
}

export const useBranchStore = create<BranchState>((set) => ({
  branches: [],
  activeBranch: null,
  setBranches: (branches) => set({ branches }),
  setActiveBranch: (activeBranch) => set({ activeBranch }),
  clearBranch: () => set({ branches: [], activeBranch: null }),
}));
