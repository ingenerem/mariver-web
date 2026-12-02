

export interface IncomeRecord {
    id: number;
    incomeSourceId: number;
    category: string;
    description: string | null;
    expectedDate: string;
    expectedAmount: number;
    received: boolean;
    receivedAmount: number | null;
    receivedDate: string | null;
}

export interface IncomeSourceRequest {
    category: string;
    description: string;
    amount: number;
    startDate: string;
    intervalValue: number;
    intervalUnit: "DAY" | "WEEK" | "MONTH" | "YEAR";
}

export interface IncomeSourceResponse extends IncomeSourceRequest {
    id: number;
    active: boolean;
}


type BaseIncomeRequest = {
  name: string;
  category: string;
  description?: string;
  amount: number;
  date: string;
  fundId?: number | null;
};

export type CreateIncomeRequest =
  | (BaseIncomeRequest & {
      incomeType: "ONE_TIME";
    })
  | (BaseIncomeRequest & {
      incomeType: "RECURRING";
      intervalValue?: number;
      intervalUnit?: "DAY" | "WEEK" | "MONTH" | "YEAR";
    });

    