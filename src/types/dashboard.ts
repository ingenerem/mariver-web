export interface BillProjectionResponse {
    nextIncomeDate: string | null;
    billsDueBeforeNextIncome: number;
    coveredByFunds: number;
    neededFromMainBalance: number;
    projectedMainBalance: number;
    coveredBillsAmount: number;
    monthlyBillsTotal: number;
    coveragePercentage: number;
}

export interface DashboardResponse {
    currentBalance: number;
    protectedBills: number;
    accountBalance: number;
    spendableAmount: number;
    billProjection: BillProjectionResponse;
}