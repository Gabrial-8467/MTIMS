import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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

export const useBranchStore = create<BranchState>()(
  persist(
    (set) => ({
      branches: [],
      activeBranch: null,
      setBranches: (branches) => set({ branches }),
      setActiveBranch: (activeBranch) => set({ activeBranch }),
      clearBranch: () => set({ branches: [], activeBranch: null }),
    }),
    {
      name: 'mtims-branch-store',
      partialize: (state) => ({ activeBranch: state.activeBranch }),
    },
  ),
);
