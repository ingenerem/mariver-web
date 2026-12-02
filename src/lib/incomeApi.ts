import type { CreateIncomeRequest, IncomeRecord, IncomeSourceRequest, IncomeSourceResponse } from "@/types/Income";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getExpectedIncome(): Promise<IncomeRecord[]> {
    const response = await fetch(`${API_BASE_URL}/api/income-records/expected`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${localStorage.getItem("mariver_token")}`,
        },
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to fetch expected income");
    }

    return response.json();
}



export async function createIncome(
    income: IncomeSourceRequest
): Promise<IncomeSourceResponse> {

    const response = await fetch(`${API_BASE_URL}/api/income-sources`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("mariver_token")}`,
        },
        body: JSON.stringify(income),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to create income");
    }

    return response.json();
}


export async function createIncomes(incomes: CreateIncomeRequest[]) {
    const response = await fetch(`${API_BASE_URL}/api/income-sources`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("mariver_token")}`,
        },
        body: JSON.stringify(incomes),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to save income");
    }

    return response;
}

export async function receiveExpectedIncome(
    recordId: number,
    request: {
        amount: number;
        date: string;
        fundId: number | null;
    }
) {
    const response = await fetch(
        `${API_BASE_URL}/api/income-records/${recordId}/receive`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("mariver_token")}`,
            },
            body: JSON.stringify(request),
        }
    );

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "Failed to record expected income");
    }

    return response.json();
}