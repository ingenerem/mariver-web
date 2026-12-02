import type { DashboardResponse } from "@/types/dashboard";

export default async function getDashboardStats(): Promise<DashboardResponse> {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/summary`, {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("mariver_token")}`,
        },
    });

    if (!response.ok) {
        throw new Error("Failed to load account");
    }

    return response.json();
}