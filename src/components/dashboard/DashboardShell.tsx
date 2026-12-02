"use client";



import { useEffect, useState } from "react";

import DashboardCard from "@/components/dashboard/DashboardCard";

import Header from "@/components/common/Header";

import Sidebar from "@/components/common/SideBar";

import StartingBalanceModal from "@/components/dashboard/StartingBalanceModal"

import BillsModal from "@/components/bills/BillsModal";

import SpendingModal from "@/components/spendings/SpendingModal";

import IncomeModal from "@/components/income/IncomeModal"

import { getUpcomingBills, payBill, getPaidBills, getOverdueBills, syncDashboard, processAutoPay } from "@/lib/billApi";

import { BillResponse } from "@/types/bill";

import getDashboardStats from "@/lib/dashboardApi"

import { TransactionResponse, TransactionSummaryResponse } from "@/types/transaction";

import { getTransactions, getTransactionSummary, reverseTransaction } from "@/lib/transactionApi";

import { formatDate } from "@/utils/dateFormat";

import { CalendarDays, ChartPie, CircleCheckBig, HandCoins, PiggyBank, Plus, ReceiptText, RefreshCw, Trash2, TrendingDown, TrendingUp, Wallet, WalletCards } from "lucide-react";


import Link from "next/link";

import {

    House,

    ArrowLeftRight,

} from "lucide-react";

import CreateFundModal, { AllocateFundModal, DeleteFundModal, ReleaseFundModal } from "@/components/dashboard/FundModal";
import { allocateFund, createFund, deleteFund, getFunds, releaseFund } from "@/lib/FundApi";
import { Fund } from "@/types/fund";
import { IncomeRecord } from "@/types/Income";
import { getExpectedIncome, receiveExpectedIncome } from "@/lib/incomeApi";
import { DashboardResponse } from "@/types/dashboard";


export default function DashboardShell() {



    const currentMonth = new Date().toLocaleString("default", { month: "long", });
    const today = new Date().toLocaleDateString("en-CA");
    const [incomeRecords, setIncomeRecords] = useState<IncomeRecord[]>([]);

    const unrecordedIncome = incomeRecords.filter(
        (income) => income.expectedDate <= today
    );

    const upcomingIncome = incomeRecords.filter(
        (income) => income.expectedDate > today
    );

    const [fundToDelete, setFundToDelete] = useState<Fund | null>(null);



    const [stats, setDashBoardStats] = useState<DashboardResponse>({
        currentBalance: 0,
        protectedBills: 0,
        accountBalance: 0,
        spendableAmount: 0,
        billProjection: {
            nextIncomeDate: null,
            billsDueBeforeNextIncome: 0,
            coveredByFunds: 0,
            neededFromMainBalance: 0,
            projectedMainBalance: 0,
            coveredBillsAmount: 0,
            coveragePercentage: 0,
            monthlyBillsTotal: 0,
        },
    });

    const availableBalance = Math.max(
        0,
        stats?.spendableAmount ?? 0
    );


    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);



    // Controls whether the starting balance modal is open or closed.

    const [isStartingBalanceModalOpen, setIsStartingBalanceModalOpen] =

        useState(false);


    // Controls whether the preset bills modal is open or closed.

    const [isBillsModalOpen, setIsBillsModalOpen] = useState(false);



    // Controls whether the Spendings modal is open or closed.

    const [isSpendingsModalOpen, setIsSpendingsModalOpen] = useState(false);



    // Controls whether the Income modal is open or closed.

    const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);



    const [transactionToReverse, setTransactionToReverse] = useState<number | null>(null);



    const [reverseReason, setReverseReason] = useState("");



    const [reverseError, setReverseError] = useState("");

    const [paymentError, setPaymentError] = useState("");



    const [isLoadingAccount, setIsLoadingAccount] = useState(true);

    const [billToPay, setBillToPay] = useState<BillResponse | null>(null);

    const [amountPaid, setAmountPaid] = useState("");

    const [paidDate, setPaidDate] = useState(

        new Date().toISOString().split("T")[0]

    );


    const [bills, setBills] = useState<BillResponse[]>([]);

    const [transactions, setTransactions] = useState<TransactionResponse[]>([]);

    const [paidBills, setPaidBills] = useState<BillResponse[]>([]);

    const [overDueBills, setOverDueBills] = useState<BillResponse[]>([]);

    const [isLoadingBills, setIsLoadingBills] = useState(false);

    const [isLoadingTransactions, setIsLoadingTransactions] = useState(false);

    const [transactionSummary, setTransactionSummary] = useState<TransactionSummaryResponse | null>(null);

    const [receivedAmount, setReceivedAmount] = useState("");
    const [receivedDate, setReceivedDate] = useState(
        new Date().toLocaleDateString("en-CA")
    );
    const [incomeFundId, setIncomeFundId] = useState<number | null>(null);
    const [incomeError, setIncomeError] = useState("");
    const [receivingIncome, setReceivingIncome] = useState(false);

    const [funds, setFunds] = useState<Fund[]>([]);

    const [createFundOpen, setCreateFundOpen] = useState(false);

    const [selectedFund, setSelectedFund] = useState<Fund | null>(null);

    const [fundAction, setFundAction] = useState<"allocate" | "release" | "delete" | null>(null);

    const [billFundId, setBillFundId] = useState<number | null>(null);
    const [incomeToReceive, setIncomeToReceive] = useState<IncomeRecord | null>(null);

    const formatCurrency = (amount: number) =>
        amount.toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
        });

    const projection = stats?.billProjection;

    const coveragePercentage = !projection
        ? 0
        : projection.monthlyBillsTotal === 0
            ? 100
            : projection.coveragePercentage;

    const todayDate = new Date();

    const nextIncomeDate = projection?.nextIncomeDate;

    const cutoffDate = nextIncomeDate
        ? new Date(`${nextIncomeDate}T00:00:00`)
        : new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 0);

    const formattedCutoffDate = cutoffDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
    });


    const handleCreateFund = async (
        name: string,
        initialAmount: number
    ) => {
        const newFund = await createFund({ name });

        if (initialAmount > 0) {
            await allocateFund(newFund.id, {
                amount: initialAmount,
            });
        }

        await loadDashboard();
    };

    const handleAllocateFund = async (fundId: number, amount: number) => {
        await allocateFund(fundId, { amount });
        await loadDashboard();
    };

    const handleReleaseFund = async (fundId: number, amount: number) => {
        await releaseFund(fundId, { amount });
        await loadDashboard();
    };


    const handleDeleteFund = async (fundId: number) => {
        await deleteFund(fundId);
        await loadDashboard();
    };


    const [paymentFundId, setPaymentFundId] = useState<number | null>(null);


    const handleReceiveIncome = async () => {
        if (!incomeToReceive || receivingIncome) return;

        const amount = receivedAmount.trim() === ""
            ? incomeToReceive.expectedAmount
            : Number(receivedAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
            setIncomeError("Enter a valid amount greater than zero.");
            return;
        }

        if (!receivedDate) {
            setIncomeError("Select the date received.");
            return;
        }

        setReceivingIncome(true);
        setIncomeError("");

        try {
            await receiveExpectedIncome(incomeToReceive.id, {
                amount,
                date: receivedDate,
                fundId: incomeFundId,
            });
            await loadDashboard();

            setIncomeToReceive(null);
            setReceivedAmount("");
            setIncomeFundId(null);

            // Refresh dashboard data here.

        } catch (error) {
            setIncomeError(
                error instanceof Error ? error.message : "Failed to record income."
            );
        } finally {
            setReceivingIncome(false);
        }
    };

    const handleMarkAsPaid = async (billId: number, paidDate: string, amount: number, paymentFundId: number | null) => {

        if (amountPaid.trim() === "") {

            setPaymentError("Please enter the amount paid.");

            return;

        }

        const actualAmount = Number(amountPaid);



        if (!Number.isFinite(actualAmount) || actualAmount <= 0) {

            setPaymentError("Please enter a valid amount greater than zero.");

            return;

        }

        try {

            await payBill(billId, paidDate, amount, paymentFundId);
            await loadDashboard();
            setAmountPaid("");
            setBillToPay(null);

        } catch (error) {

            console.error("Failed to pay bill:", error);

        }

    };

    const fundCards = funds.map((fund) => (
        <div
            key={fund.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2"
        >
            <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                    {fund.name}
                </p>
                <p className="text-sm font-bold text-slate-900">
                    {formatCurrency(fund.balance)}
                </p>
                <p className="text-xs text-slate-500">
                    Available: {formatCurrency(fund.availableBalance)}
                </p>
            </div>

            <div className="flex shrink-0 gap-1">
                <button
                    onClick={() => {
                        setSelectedFund(fund);
                        setFundAction("allocate");

                    }}
                    className="rounded-lg bg-green-600 px-2 py-1 text-xs text-white"
                >
                    Add
                </button>


                <button
                    onClick={() => {
                        setSelectedFund(fund);
                        setFundAction("release");
                    }}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                >
                    Release
                </button>

                <button
                    onClick={() => {
                        setSelectedFund(fund)
                        setFundAction("delete")
                    }}
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        </div>
    ));

    {
        fundToDelete && (
            <div className="mb-2 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-medium text-slate-800">
                    Delete "{fundToDelete.name}"?
                </p>

                <p className="mt-1 text-xs text-slate-500">
                    Any remaining money will be released to your main balance.
                </p>

                <div className="mt-3 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setFundToDelete(null)}
                        className="rounded-md px-3 py-1 text-xs text-slate-600 hover:bg-red-100"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={async () => {
                            try {
                                await deleteFund(fundToDelete.id);
                                setFundToDelete(null);
                                await loadDashboard();
                            } catch (error) {
                                console.error("Failed to delete fund:", error);
                            }
                        }}
                        className="rounded-md bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700"
                    >
                        Delete
                    </button>
                </div>
            </div>
        )
    }
    // Loads saved balance from the browser when the dashboard first opens.

    useEffect(() => {
        loadDashboard();
    }, []);


    const loadDashboard = async () => {
        try {
            setIsLoadingAccount(true);

            // Complete dashboard calculations and any backend updates first
            const stats = await getDashboardStats();

            const [
                upcoming,
                overdue,
                paid,
                fundsData,
                transactions,
                transactionSummary,
                incomeData
            ] = await Promise.all([
                getUpcomingBills(),
                getOverdueBills(),
                getPaidBills(),
                getFunds(),
                getTransactions(),
                getTransactionSummary(),
                getExpectedIncome()
            ]);

            setDashBoardStats(stats);
            setBills(upcoming);
            setOverDueBills(overdue);
            setPaidBills(paid);
            setFunds(fundsData);
            setTransactions(transactions);
            setTransactionSummary(transactionSummary);
            setIncomeRecords(incomeData);
        } catch (error) {
            console.error("Failed to load dashboard:", error);
        } finally {
            setIsLoadingAccount(false);
        }
    };


    function formatEnumLabel(value: string): string {

        return value

            .toLowerCase()

            .replaceAll("_", " ")

            .replace(/\b\w/g, (char) => char.toUpperCase());

    }







    useEffect(() => {

        loadDashboard()

    }, []);







    const handleReverseTransaction = async (transactionId: number) => {


        try {

            setReverseError("");



            await reverseTransaction(transactionId, reverseReason.trim());



            await loadDashboard();



            setTransactionToReverse(null);

            setReverseReason("");

        } catch (error) {

            setReverseError(

                error instanceof Error

                    ? error.message

                    : "Failed to reverse transaction."

            );

        }

    }


    const selectedTransaction = transactions.find(
        (transaction) => transaction.id === transactionToReverse
    );

    const isAdjustment = selectedTransaction?.type === "ADJUSTMENT";


    return (

        <main className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900">



            {/* Desktop sidebar */}

            <Sidebar />


            {/* Mobile sidebar */}

            {isMobileMenuOpen && (

                <div className="fixed inset-0 z-50 md:hidden">

                    <div

                        className="absolute inset-0 bg-black/30 backdrop-blur-[0.5px]"

                        onClick={() => setIsMobileMenuOpen(false)}

                    />

                    <aside className="relative h-full w-16 bg-white shadow-xl">

                        <button

                            type="button"

                            onClick={() => setIsMobileMenuOpen(false)}

                            className="absolute right-1 top-1 text-xl text-slate-600"

                        >

                            ×

                        </button>

                        <Sidebar />

                    </aside>



                </div>

            )}



            <div className="flex min-h-0 min-w-0 flex-1 flex-col">

                <div className="shrink-0">

                    <Header />

                </div>

                <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto lg:grid-cols-10 lg:overflow-hidden">
                    <div className="flex min-h-0 min-w-0 flex-col gap-4 lg:col-span-7">

                        <section className="lg:shrink-0">

                            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setIsIncomeModalOpen(true)}
                                        className="flex items-center gap-3 rounded-xl bg-green-50 px-3 py-2 text-left transition hover:bg-green-100"

                                    >

                                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-xl font-semibold text-green-600">

                                            +

                                        </span>
                                        <div>

                                            <p className="font-medium text-slate-900">

                                                Add income

                                            </p>

                                            <p className="text-xs text-slate-500">

                                                Record income or payment

                                            </p>

                                        </div>

                                    </button>



                                    <button

                                        onClick={() => setIsBillsModalOpen(true)}

                                        className="flex items-center gap-3 rounded-xl bg-blue-50 px-3 py-2 text-left transition hover:bg-blue-100"

                                    >

                                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xl font-semibold text-blue-600">

                                            +

                                        </span>

                                        <div>

                                            <p className="font-medium text-slate-900">

                                                Add bill(s)

                                            </p>

                                            <p className="text-xs text-slate-500">

                                                Record recurring bills

                                            </p>

                                        </div>

                                    </button>

                                    <button

                                        onClick={() => setIsSpendingsModalOpen(true)}

                                        className="flex items-center gap-3 rounded-xl bg-orange-50 px-3 py-2 text-left transition hover:bg-orange-100"

                                    >

                                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-xl font-semibold text-orange-600">

                                            +

                                        </span>



                                        <div>

                                            <p className="font-medium text-slate-900">

                                                Add spending

                                            </p>

                                            <p className="text-xs text-slate-500">

                                                Record an expense

                                            </p>

                                        </div>

                                    </button>



                                </div>



                            </div>

                        </section>



                        {/* Desktop top cards*/}

                        <section className="hidden items-start gap-4 lg:grid lg:grid-cols-3 lg:shrink-0">

                            <DashboardCard

                                title="Total balance"
                                background="bg-green-50/60"

                                className="w-full justify-self-center p-2"
                            >
                                <button

                                    type="button"

                                    onClick={() => setIsStartingBalanceModalOpen(true)}

                                    className="w-full text-left"

                                >

                                    <div className="mt-3 pt-3">

                                        {isLoadingAccount ? (

                                            <p className="text-xl font-bold">Loading...</p>

                                        ) : stats.currentBalance === null ? (

                                            <>

                                                <p className="text-xl font-bold">Not set</p>

                                                <p className="mt-1 text-xs font-medium text-blue-600">

                                                    Set starting balance

                                                </p>

                                            </>

                                        ) : (

                                            <>

                                                <div className="flex items-center justify-between">

                                                    <p className="text-xl font-bold">

                                                        ${stats.currentBalance}

                                                    </p>



                                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100">

                                                        <WalletCards className="h-5 w-5 text-green-600" />

                                                    </div>

                                                </div>

                                                <div className="mt-1 flex items-center justify-between gap-2">
                                                    <p className="text-xs text-slate-600">
                                                        Current active balance
                                                    </p>

                                                    <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-blue-500">
                                                        <RefreshCw className="h-3 w-3" />
                                                        Adjust
                                                    </span>
                                                </div>

                                            </>

                                        )}

                                    </div>

                                </button>

                            </DashboardCard>


                            <DashboardCard

                                title="Main Account Balance"
                                background="bg-blue-50/60"
                                className="w-full justify-self-center p-2"

                            >

                                <div className="mt-3 pt-3">

                                    {isLoadingAccount ? (

                                        <p className="text-xl font-bold">Loading...</p>

                                    ) : stats.accountBalance === null ? (

                                        <p className="text-xl font-bold">$0</p>

                                    ) : (

                                        <>

                                            <div className="flex items-center justify-between">

                                                <p className="text-xl font-bold">

                                                    ${stats.accountBalance}

                                                </p>



                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100">

                                                    <HandCoins className="h-5 w-5 text-orange-600" />

                                                </div>

                                            </div>



                                            <p

                                                className={`mt-1 text-xs ${stats.accountBalance < 0

                                                    ? "text-red-600"

                                                    : "text-blue-600"

                                                    }`}

                                            >

                                                {stats.accountBalance < 0

                                                    ? `$${Math.abs(stats.accountBalance)} beyond available funds`

                                                    : "Includes unpaid bills and spendable money"}

                                            </p>

                                        </>

                                    )}

                                </div>

                            </DashboardCard>


                            <DashboardCard
                                title="Total bills due"
                                background="bg-orange-50/60"
                                subtitle={`(${currentMonth})`}
                                className="max-w-[1500px] p-3 [&_h3_span]:block">

                                <div className="mt-3 pt-3">

                                    {isLoadingAccount ? (

                                        <p className="text-xl font-bold">Loading...</p>

                                    ) : stats.protectedBills === null ? (

                                        <p className="text-xl font-bold">No bills found</p>

                                    ) : stats.protectedBills === 0 ? (

                                        <>

                                            <p className="text-xl font-semibold text-stale-400">

                                                All bills paid

                                            </p>



                                            <p className="mt-1 text-xs text-green-600">

                                                Nothing currently due

                                            </p>

                                        </>

                                    ) : (

                                        <>


                                            <div className="flex items-center justify-between">

                                                <p className="text-xl font-bold">

                                                    ${stats.protectedBills}

                                                </p>



                                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100">

                                                    <ReceiptText className="h-5 w-5 text-green-600" />

                                                </div>

                                            </div>

                                            <p className="mt-1 text-xs text-orange-600">

                                                Total unpaid bills

                                            </p>

                                        </>

                                    )}

                                </div>

                            </DashboardCard>

                        </section>

                        <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-hidden lg:pr-1">

                            {/*Mobile view top cards */}


                            <section className="grid grid-cols-2 gap-4 mx-auto max-w-[1500px] lg:hidden">

                                <DashboardCard title="Total balance" className="max-w-[250px] p-3">

                                    <button

                                        type="button"

                                        // Opens modal when card is clicked.

                                        onClick={() => setIsStartingBalanceModalOpen(true)}

                                        className="w-full text-left"

                                    >

                                        <div className="mt-3 border-t-4 border-green-500 pt-3">

                                            {stats.currentBalance === null ? (

                                                <>

                                                    <p className="text-xl font-bold">Not set</p>

                                                    <p
                                                        // Opens the modal when clicked.

                                                        onClick={() => setIsStartingBalanceModalOpen(true)}
                                                        className="mt-1 text-xs font-medium text-blue-600 hover:underline"

                                                    >
                                                        Set starting balance

                                                    </p>

                                                </>

                                            ) : (

                                                <>

                                                    <p className="text-2xl font-bold">

                                                        ${stats.currentBalance}

                                                    </p>

                                                    <p className="mt-1 text-xs text-black">

                                                        Current active balance

                                                    </p>

                                                    <p className="text-xs font-medium text-slate-500">

                                                        <span>⇄</span>

                                                        Adjust

                                                    </p>

                                                </>

                                            )}



                                        </div>

                                    </button>

                                </DashboardCard>

                                <DashboardCard

                                    title="Main Account Balance"

                                    className="w-full justify-self-center p-3"

                                >

                                    <div className="mt-3 border-t-4 border-blue-500 pt-3">

                                        {isLoadingAccount ? (

                                            <p className="text-xl font-bold">Loading...</p>

                                        ) : stats.accountBalance === null ? (

                                            <p className="text-xl font-bold">$0</p>

                                        ) : (

                                            <>

                                                <div className="flex items-center justify-between">

                                                    <p className="text-2xl font-bold">

                                                        ${stats.accountBalance}

                                                    </p>



                                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100">

                                                        <HandCoins className="h-5 w-5 text-orange-600" />

                                                    </div>

                                                </div>



                                                <p

                                                    className={`mt-1 text-xs ${stats.accountBalance < 0

                                                        ? "text-red-600"

                                                        : "text-blue-600"

                                                        }`}

                                                >

                                                    {stats.accountBalance < 0

                                                        ? `$${Math.abs(stats.accountBalance)} beyond available funds`

                                                        : "Includes unpaid bills and spendable money"}

                                                </p>

                                            </>

                                        )}

                                    </div>

                                </DashboardCard>

                                <DashboardCard title="Total bills due" subtitle={`(${currentMonth})`} className="max-w-[1500px] p-3">

                                    <div className="mt-3 border-t-4 border-orange-500 pt-3">

                                        {isLoadingAccount ? (

                                            <p className="text-xl font-bold">Loading...</p>

                                        ) : stats.protectedBills === null ? (

                                            <p className="text-xl font-bold">No bills found</p>

                                        ) : stats.protectedBills === 0 ? (

                                            <>

                                                <p className="text-xl font-semibold text-stale-400">

                                                    All bills paid

                                                </p>



                                                <p className="mt-1 text-xs text-green-600">

                                                    Nothing currently due

                                                </p>

                                            </>

                                        ) : (

                                            <>

                                                <p className="text-2xl font-bold">

                                                    ${stats.protectedBills}

                                                </p>



                                                <p className="mt-1 text-xs text-blue-600">

                                                    Total unpaid bills

                                                </p>

                                            </>

                                        )}

                                    </div>

                                </DashboardCard>



                                <DashboardCard title="Spendable money" className="max-w-[250px] p-3">

                                    <div className="mt-3 border-t-4 border-blue-500 pt-3">

                                        {isLoadingAccount ? (

                                            <>
                                                <p className="text-xl font-bold">Loading...</p>

                                            </>

                                        ) : stats.spendableAmount === null ? (

                                            <>
                                                <p className="text-xl font-bold">$0</p>

                                            </>

                                        ) : (

                                            <>

                                                <p className="text-2xl font-bold">

                                                    ${stats.spendableAmount}

                                                </p>



                                                <p className="mt-1 text-xs text-green-600">

                                                    Available now

                                                </p>



                                            </>

                                        )}

                                    </div>

                                </DashboardCard>
                                <div className="grid grid-cols-2 gap-3">
                                    {fundCards}
                                </div>

                            </section>

                            <section className="grid grid-cols-1 gap-3 xl:h-52 xl:shrink-0 xl:grid-cols-3">
                                <DashboardCard

                                    title="Recent transactions"

                                    tittle_color="text-green-700"

                                    subtitle={`(${currentMonth})`}

                                    className="w-full p-3 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden"

                                >

                                    <div className="mt-3 max-h-40 xl:max-h-none xl:min-h-0 xl:flex-1 space-y-2 overflow-y-auto pr-1 text-sm">

                                        {isLoadingAccount ? (

                                            <p className="text-sm text-slate-500">

                                                Loading...

                                            </p>

                                        ) : transactions.length === 0 ? (

                                            <div className="flex min-h-24 flex-col items-center justify-center text-center">

                                                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">

                                                    <ReceiptText className="h-5 w-5 text-slate-500" />

                                                </div>



                                                <p className="text-sm font-medium text-slate-700">

                                                    No transactions yet

                                                </p>



                                                <p className="mt-1 text-xs text-slate-400">

                                                    Add income or spending to see your activity here.

                                                </p>

                                            </div>

                                        ) : (

                                            <div className="space-y-3">

                                                {transactions.map((transaction) => (
                                                    <div
                                                        key={transaction.id}
                                                        className="flex items-center justify-between rounded-xl border border-slate-200 p-2"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-medium text-slate-900">
                                                                {transaction.name}
                                                            </p>

                                                            <p className="text-xs text-slate-500">
                                                                {transaction.transactionDate}

                                                                {" • "}

                                                                {transaction.transactionSource === "SPENDING"

                                                                    ? "Spending"

                                                                    : transaction.transactionSource === "BILL"

                                                                        ? "Bill"

                                                                        : "Income"}

                                                                {" • "}

                                                                {transaction.category}

                                                                {" • "}
                                                                <span className="text-slate-600">
                                                                    {transaction.fundName}
                                                                </span>
                                                            </p>
                                                        </div>

                                                        <div className="flex shrink-0 flex-col items-end gap-2">
                                                            <p
                                                                className={`font-semibold ${transaction.type === "INFLOW"
                                                                    ? "text-green-600"
                                                                    : "text-orange-600"
                                                                    }`}
                                                            >
                                                                ${transaction.amount.toFixed(2)}
                                                            </p>

                                                            {transaction.autoPaid ? (
                                                                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                                                                    Auto-paid
                                                                </span>
                                                            ) : (

                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setTransactionToReverse(transaction.id);
                                                                        setReverseReason("");
                                                                        setReverseError("");
                                                                    }}
                                                                    className="rounded-lg bg-orange-300 px-3 py-1 text-xs font-medium text-white hover:bg-orange-400"
                                                                >
                                                                    Reverse
                                                                </button>

                                                            )}
                                                        </div>

                                                    </div>

                                                ))}

                                            </div>

                                        )}

                                    </div>

                                </DashboardCard>

                                <DashboardCard

                                    title="Upcoming Bills"
                                    subtitle="(Next 30 days)"
                                    tittle_color="text-blue-700"
                                    className="w-full p-3 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden">

                                    <div className="mt-3 max-h-40 xl:max-h-none xl:min-h-0 xl:flex-1 space-y-2 overflow-y-auto pr-1">

                                        {bills.length === 0 ? (

                                            <div className="flex min-h-24 flex-col items-center justify-center text-center">

                                                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-lg text-blue-600">

                                                    📅

                                                </div>



                                                <p className="text-sm font-medium text-slate-700">

                                                    No upcoming bills

                                                </p>



                                                <p className="mt-1 text-xs text-slate-400">

                                                    Add a bill to keep track of upcoming payments.

                                                </p>

                                            </div>

                                        ) : (

                                            <div className="space-y-3">

                                                {bills.map((bill) => (

                                                    <div

                                                        key={bill.id}

                                                        className="flex items-center justify-between rounded-xl border border-slate-200 p-2"
                                                    >
                                                        <div>

                                                            <p className="font-medium text-slate-900">

                                                                {bill.billName}

                                                            </p>

                                                            <p className="text-xs text-slate-500">
                                                                {bill.category} • Due {bill.dueDate}

                                                            </p>

                                                            {bill.autoPay && (
                                                                <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">

                                                                    Auto-pay
                                                                </span>
                                                            )}

                                                        </div>
                                                        <div className="shrink-0 text-right">

                                                            <p className="font-semibold text-slate-900">
                                                                ${bill.estimatedAmount}

                                                            </p>

                                                            <button

                                                                type="button"

                                                                onClick={() => {

                                                                    setBillToPay(bill)
                                                                    setAmountPaid("");
                                                                    setPaymentError("");
                                                                    setPaymentFundId(bill.fundId ?? null);

                                                                }}

                                                                className={

                                                                    bill.autoPay

                                                                        ? "rounded-lg bg-emerald-900 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                                                                        : "rounded-lg bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700"
                                                                }

                                                            >

                                                                Mark Paid

                                                            </button>

                                                        </div>

                                                    </div>

                                                ))}

                                            </div>

                                        )}



                                    </div>



                                </DashboardCard>



                                <DashboardCard title="Over due bills" tittle_color="text-red-700" className="w-full p-3 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden">

                                    <div className="mt-3 max-h-40 xl:max-h-none xl:min-h-0 xl:flex-1 space-y-2 overflow-y-auto pr-1 text-sm">

                                        {isLoadingBills ? (

                                            <p className="text-sm text-slate-500">Loading bills...</p>

                                        ) : overDueBills.length === 0 ? (

                                            <div className="flex min-h-24 flex-col items-center justify-center text-center">

                                                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-red-100">

                                                    <CircleCheckBig className="h-5 w-5 text-red-500" />

                                                </div>



                                                <p className="text-sm font-medium text-slate-700">

                                                    No overdue bills

                                                </p>



                                                <p className="mt-1 text-xs text-slate-400">

                                                    You're all caught up!

                                                </p>

                                            </div>

                                        ) : (

                                            <div className="space-y-3">

                                                {overDueBills.map((bill) => (

                                                    <div

                                                        key={bill.id}

                                                        className="flex items-center justify-between rounded-xl border border-slate-200 p-2"

                                                    >

                                                        <div>

                                                            <p className="font-medium text-slate-900">

                                                                {bill.billName}

                                                            </p>



                                                            <p className="text-xs text-slate-500">

                                                                {bill.category} • Due {bill.dueDate}

                                                            </p>



                                                        </div>



                                                        <div className="shrink-0 text-right">

                                                            <p className="font-semibold text-slate-900">

                                                                ${bill.estimatedAmount.toFixed(2)}

                                                            </p>



                                                            <button

                                                                type="button"

                                                                onClick={() => {

                                                                    setBillToPay(bill)

                                                                    setAmountPaid("");

                                                                    setPaymentError("");
                                                                    setPaymentFundId(bill.fundId ?? null);

                                                                }}

                                                                className="rounded-lg bg-red-700 px-3 py-1 text-xs font-medium text-white hover:bg-red-950"

                                                            >

                                                                Mark Paid

                                                            </button>

                                                        </div>

                                                    </div>

                                                ))}



                                            </div>

                                        )}



                                    </div>



                                </DashboardCard>

                            </section>

                            <section className="grid grid-cols-1 gap-1 xl:h-45 xl:shrink-0 xl:grid-cols-3">

                                <DashboardCard
                                    title="Expected income"
                                    tittle_color="text-green-700"
                                    className="w-full p-3 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden"
                                >
                                    <div className="mt-1 max-h-40 xl:max-h-none xl:min-h-0 xl:flex-1 space-y-3 overflow-y-auto pr-1 text-sm">

                                        {isLoadingAccount ? (
                                            <p className="text-sm text-slate-500">Loading...</p>

                                        ) : incomeRecords.length === 0 ? (
                                            <div className="flex min-h-24 flex-col items-center justify-center text-center">
                                                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                                                    <Wallet className="h-5 w-5 text-slate-500" />
                                                </div>

                                                <p className="text-sm font-medium text-slate-700">
                                                    No expected income
                                                </p>

                                                <p className="mt-1 text-xs text-slate-400">
                                                    Add recurring income to see expected payments here.
                                                </p>
                                            </div>

                                        ) : (
                                            <>
                                                {unrecordedIncome.length > 0 && (
                                                    <div className="space-y-1">
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">
                                                            Unrecorded
                                                        </p>

                                                        {unrecordedIncome.map((income) => (
                                                            <div
                                                                key={income.id}
                                                                className="flex items-center justify-between gap-1 rounded-xl border border-orange-200 px-2 py-1"
                                                            >
                                                                <div className="min-w-0">
                                                                    <p className="font-medium text-slate-900">
                                                                        {income.description || income.category}
                                                                    </p>
                                                                    <p className="text-xs text-slate-500">
                                                                        Expected {income.expectedDate}
                                                                    </p>
                                                                </div>

                                                                <div className="flex shrink-0 flex-col items-end gap-1">
                                                                    <p className="font-semibold text-green-600">
                                                                        ${income.expectedAmount.toFixed(2)}
                                                                    </p>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setIncomeToReceive(income)}
                                                                        className="rounded-lg bg-green-600 px-1 py-1 text-xs font-medium text-white hover:bg-green-700"
                                                                    >
                                                                        Record
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {upcomingIncome.length > 0 && (
                                                    <div className="space-y-2">
                                                        <p className="text-xs font-semibold uppercase tracking-wide text-green-500">
                                                            Upcoming
                                                        </p>

                                                        {upcomingIncome.map((income) => (
                                                            <div
                                                                key={income.id}
                                                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2"
                                                            >
                                                                <div className="min-w-0">
                                                                    <p className="font-medium text-slate-900">
                                                                        {income.description || income.category}
                                                                    </p>
                                                                    <p className="text-xs text-slate-500">
                                                                        Expected {income.expectedDate}
                                                                    </p>
                                                                </div>

                                                                <div className="flex shrink-0 flex-col items-end gap-2">
                                                                    <p className="font-semibold text-green-600">
                                                                        ${income.expectedAmount.toFixed(2)}
                                                                    </p>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setIncomeToReceive(income)}
                                                                        className="rounded-lg bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700"
                                                                    >
                                                                        Mark received
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </DashboardCard>



                                {/* Spending & Income */}
                                <DashboardCard
                                    title="Spending & Income"
                                    subtitle={`(${currentMonth})`}
                                    className="w-full p-3 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden"
                                >
                                    <div className="mt-2 grid grid-cols-2 divide-x divide-slate-200">

                                        {/* Spending */}
                                        <div className="min-w-0 pr-3">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                <TrendingDown className="h-4 w-4 text-orange-600" />
                                                Spending
                                            </div>

                                            <p className="mt-1 text-lg font-bold text-orange-600">
                                                ${transactionSummary?.totalExpenses.toFixed(2) ?? "0.00"}
                                            </p>

                                            <div className="mt-2 space-y-1 text-xs text-slate-500">
                                                <div className="flex justify-between gap-2">
                                                    <span>Bills</span>
                                                    <span className="font-medium text-slate-700">
                                                        ${transactionSummary?.totalBillExpenses.toFixed(2) ?? "0.00"}
                                                    </span>
                                                </div>

                                                <div className="flex justify-between gap-2">
                                                    <span>Other</span>
                                                    <span className="font-medium text-slate-700">
                                                        ${transactionSummary?.totalOtherExpenses.toFixed(2) ?? "0.00"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Income */}
                                        <div className="min-w-0 pl-3">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                <TrendingUp className="h-4 w-4 text-green-600" />
                                                Income
                                            </div>

                                            <p className="mt-1 text-lg font-bold text-green-600">
                                                ${transactionSummary?.totalIncome.toFixed(2) ?? "0.00"}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-500">
                                                Recorded through {formatDate(new Date())}
                                            </p>
                                        </div>
                                    </div>
                                </DashboardCard>


                                {/* Highest Categories */}
                                <DashboardCard
                                    title="Highest Categories"
                                    subtitle={`(${currentMonth})`}
                                    className="w-full p-3 xl:flex xl:min-h-0 xl:flex-col xl:overflow-hidden"
                                >
                                    <div className="mt-2 grid grid-cols-2 divide-x divide-slate-200">

                                        {/* Highest Spending Category */}
                                        <div className="min-w-0 pr-3">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                <ChartPie className="h-4 w-4 shrink-0 text-orange-600" />
                                                Spending
                                            </div>

                                            <p className="mt-1 break-words text-sm font-semibold text-orange-600">
                                                {transactionSummary?.topSpendingCategory?.category ?? "—"}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-500">
                                                ${transactionSummary?.topSpendingCategory?.totalAmount.toFixed(2) ?? "0.00"} spent
                                            </p>
                                        </div>

                                        {/* Highest Bill Category */}
                                        <div className="min-w-0 pl-3">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                                <ReceiptText className="h-4 w-4 shrink-0 text-blue-600" />
                                                Bills
                                            </div>

                                            <p className="mt-1 break-words text-sm font-semibold text-blue-600">
                                                {transactionSummary?.topBillCategory?.category
                                                    ? transactionSummary.topBillCategory.category.charAt(0).toUpperCase() +
                                                    transactionSummary.topBillCategory.category.slice(1).toLowerCase()
                                                    : "—"}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-500">
                                                ${transactionSummary?.topBillCategory?.totalAmount.toFixed(2) ?? "0.00"} spent
                                            </p>
                                        </div>
                                    </div>
                                </DashboardCard>



                            </section>

                        </div>
                    </div>

                    <div className="flex min-h-0 min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-3">
                        <DashboardCard
                            title="Bills Overview"
                            className="flex min-h-0 flex-1 flex-col justify-between p-5"
                        >

                            <p className="text-sm text-slate-500">
                                {new Date().toLocaleDateString("en-US", {
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>

                            <div className="mt-5 flex items-start justify-between">
                                <div>
                                    <p className="text-base font-semibold text-slate-900">
                                        {nextIncomeDate
                                            ? "Due Before Next Income"
                                            : `Due in ${todayDate.toLocaleDateString("en-US", { month: "long" })}`}
                                    </p>

                                    <p className="text-xs text-slate-500">
                                        {formattedCutoffDate}
                                    </p>
                                </div>

                                <p className="text-2xl font-bold text-red-900">
                                    {formatCurrency(projection?.billsDueBeforeNextIncome ?? 0)}
                                </p>
                            </div>

                            <div className="mt-3 rounded-2xl bg-violet-50 p-3">

                                <div className="flex justify-between text-sm">
                                    <span>Covered through Funds</span>

                                    <span className="font-semibold">{formatCurrency(projection?.coveredByFunds ?? 0)}</span>
                                </div>

                                <div className="mt-1 flex justify-between text-sm">
                                    <span>Needed from Main Balance</span>
                                    <span className="font-semibold">{formatCurrency(projection?.neededFromMainBalance ?? 0)}</span>
                                </div>

                                <div className="my-3 border-t border-violet-200" />

                                <p className="text-sm text-slate-600">
                                    Balance After These Bills
                                </p>

                                <p className="text-2xl font-bold text-green-600">
                                    {formatCurrency(projection?.projectedMainBalance ?? 0)}
                                </p>

                            </div>

                            <div className="mt-5">

                                <div className="flex items-start justify-between gap-3">
                                    <p className="min-w-0 flex-1 text-sm font-semibold">
                                        Monthly Bills Covered Before Next Income
                                    </p>
                                    <p className="shrink-0 text-lg font-bold">
                                        {coveragePercentage.toFixed(0)}%
                                    </p>

                                </div>

                                <div className="mt-2 h-3 overflow-hidden rounded-full bg-green-100">
                                    <div
                                        className="h-full rounded-full bg-green-600"
                                        style={{ width: `${Math.min(100, Math.max(0, coveragePercentage))}%` }}
                                    />
                                </div>

                                <div className="mt-2 flex justify-between gap-2 text-xs text-slate-500">

                                    <span>
                                        {formatCurrency(projection?.coveredBillsAmount ?? 0)} of{" "}
                                        {formatCurrency(projection?.monthlyBillsTotal ?? 0)}
                                    </span>

                                    <span>
                                        {Math.max(0, 100 - coveragePercentage).toFixed(0)}% remaining
                                    </span>
                                </div>
                            </div>

                        </DashboardCard>
                        <DashboardCard
                            title={
                                <div className="flex w-full items-center justify-between gap-4">
                                    <span>Funds ({funds.length} of 5)</span>
                                    <button
                                        onClick={() => setCreateFundOpen(true)}
                                        disabled={funds.length >= 5}
                                        className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        + Add Fund
                                    </button>
                                </div>
                            }
                            className="flex h-44 min-h-0 shrink-0 flex-col p-3"
                        >
                            {funds.length === 0 ? (
                                <p className="py-4 text-center text-m text-slate-600">
                                    No funds yet. Set money aside for what matters.
                                </p>
                            ) : (
                                <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto">
                                    {fundCards}
                                </div>)}
                        </DashboardCard>
                    </div>

                </div>

            </div >



            {isStartingBalanceModalOpen && (

                <StartingBalanceModal

                    onClose={() => setIsStartingBalanceModalOpen(false)}



                    // Receives the amount from the modal

                    // and updates the dashboard state.

                    onSave={async (amount) => {

                        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/accounts/me`, {

                            method: "PATCH",

                            headers: {

                                "Content-Type": "application/json",

                                Authorization: `Bearer ${localStorage.getItem("mariver_token")}`,

                            },

                            body: JSON.stringify({ currentBalance: amount }),

                        });

                        if (!response.ok) {

                            throw new Error("Failed to update balance");

                        }

                        const updatedAccount = await response.json();

                        setIsStartingBalanceModalOpen(false);

                        loadDashboard();

                    }}

                />

            )}



            {isBillsModalOpen && (

                <BillsModal

                    funds={funds}
                    onClose={() => setIsBillsModalOpen(false)}

                    onSaveSuccess={async () => {

                        await loadDashboard();

                        setIsBillsModalOpen(false);

                    }}



                />

            )}

            {incomeToReceive && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">

                        <h2 className="text-lg font-semibold text-slate-900">
                            Record income
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {incomeToReceive.description || incomeToReceive.category}
                        </p>

                        <div className="mt-4">
                            <label className="block text-sm font-medium text-slate-700">
                                Amount received
                            </label>

                            {incomeError && (
                                <p className="mt-1 text-xs text-red-500">
                                    {incomeError}
                                </p>
                            )}

                            <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={receivedAmount}
                                placeholder={incomeToReceive.expectedAmount.toFixed(2)}
                                onChange={(e) => {
                                    setReceivedAmount(e.target.value);
                                    setIncomeError("");
                                }}
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>

                        <div className="mt-4">
                            <label className="block text-sm font-medium text-slate-700">
                                Date received
                            </label>

                            <input
                                type="date"
                                value={receivedDate}
                                max={new Date().toLocaleDateString("en-CA")}
                                onChange={(e) => setReceivedDate(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>

                        <div className="mt-4">
                            <label className="block text-sm font-medium text-slate-700">
                                Deposit into
                            </label>

                            <select
                                value={incomeFundId ?? ""}
                                onChange={(e) =>
                                    setIncomeFundId(
                                        e.target.value === "" ? null : Number(e.target.value)
                                    )
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="">Main Balance</option>

                                {funds.map((fund) => (
                                    <option key={fund.id} value={fund.id}>
                                        {fund.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={receivingIncome}
                                onClick={() => {
                                    setIncomeToReceive(null);
                                    setReceivedAmount("");
                                    setIncomeError("");
                                }}
                                className="rounded-lg border px-4 py-2 text-sm"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={receivingIncome}
                                onClick={handleReceiveIncome}
                                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                            >
                                {receivingIncome ? "Recording..." : "Record Income"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {billToPay && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">

                    <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">

                        <h2 className="text-lg font-semibold text-slate-900">

                            Mark as paid?

                        </h2>



                        <div className="mt-4">

                            <label className="block text-sm font-medium text-slate-700">

                                Amount paid

                            </label>

                            {paymentError && (

                                <p className="mt-1 text-xs text-red-500">

                                    {paymentError}

                                </p>

                            )}



                            <input

                                type="number"

                                value={amountPaid}

                                placeholder={billToPay.estimatedAmount.toFixed(2)}

                                onChange={(e) => {

                                    setAmountPaid(e.target.value);

                                    setPaymentError("");

                                }}

                                autoComplete="off"

                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"

                            />

                        </div>



                        <div className="mt-4">

                            <label className="block text-sm font-medium text-slate-700">

                                Date paid

                            </label>



                            <input

                                type="date"

                                value={paidDate}

                                min={`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-01`}

                                max={new Date().toISOString().split("T")[0]}

                                onChange={(e) => setPaidDate(e.target.value)}

                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"

                            />



                        </div>

                        <div className="mt-4">
                            <label className="block text-sm font-medium text-slate-700">
                                Pay from
                            </label>

                            <select
                                value={paymentFundId ?? ""}
                                onChange={(e) =>
                                    setPaymentFundId(
                                        e.target.value === "" ? null : Number(e.target.value)
                                    )
                                }
                                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="">Main Balance</option>

                                {funds.map((fund) => (
                                    <option key={fund.id} value={fund.id}>
                                        {fund.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">

                            <button

                                type="button"

                                onClick={() => { setBillToPay(null); setAmountPaid(""); }}

                                className="rounded-lg border px-4 py-2 text-sm"

                            >

                                Cancel

                            </button>



                            <button

                                type="button" onClick={() =>

                                    handleMarkAsPaid(billToPay.id, paidDate, Number(amountPaid), paymentFundId)

                                }

                                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"

                            >

                                Mark Paid

                            </button>

                        </div>

                    </div>

                </div>

            )}


            {

                isSpendingsModalOpen && (

                    <SpendingModal

                        funds={funds}

                        onClose={() => setIsSpendingsModalOpen(false)}

                        onSaveSuccess={async () => {


                            await loadDashboard();

                            setIsSpendingsModalOpen(false);

                        }

                        }



                    />

                )

            }







            {isIncomeModalOpen && (

                <IncomeModal

                    onClose={() => setIsIncomeModalOpen(false)}
                    onSaveSuccess={async () => {

                        await loadDashboard();
                        setIsIncomeModalOpen(false);
                    }
                    }

                    funds={funds}

                />

            )

            }


            {transactionToReverse !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

                        {isAdjustment ? (
                            <>
                                <h3 className="text-lg font-semibold text-slate-900">
                                    Balance Adjustment
                                </h3>

                                <p className="mt-3 text-sm text-slate-600">
                                    Balance adjustments cannot be reversed or deleted.
                                    To correct your balance, create a new adjustment
                                    with the correct amount. Your previous adjustment
                                    will remain in your transaction history.
                                </p>

                                <div className="mt-6 flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTransactionToReverse(null);
                                            setReverseReason("");
                                            setReverseError("");
                                        }}
                                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                                    >
                                        Close
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTransactionToReverse(null);
                                            setReverseReason("");
                                            setReverseError("");
                                            setIsStartingBalanceModalOpen(true);
                                        }}
                                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                    >
                                        Adjust Balance
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <h3 className="text-lg font-semibold text-slate-900">
                                    Reverse Transaction
                                </h3>

                                <p className="mt-2 text-sm text-slate-600">
                                    Please provide a reason for reversing this transaction.
                                </p>

                                <textarea
                                    value={reverseReason}
                                    onChange={(e) => setReverseReason(e.target.value)}
                                    placeholder="Reason for reversal"
                                    className="mt-4 w-full rounded-lg border border-slate-300 p-3 text-sm"
                                    rows={3}
                                />

                                {reverseError && (
                                    <p className="mt-2 text-sm text-red-600">
                                        {reverseError}
                                    </p>
                                )}

                                <div className="mt-6 flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTransactionToReverse(null);
                                            setReverseReason("");
                                            setReverseError("");
                                        }}
                                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleReverseTransaction(transactionToReverse)
                                        }
                                        className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                                    >
                                        Reverse
                                    </button>
                                </div>
                            </>
                        )}

                    </div>
                </div>
            )}

            <CreateFundModal
                open={createFundOpen}
                onClose={() => setCreateFundOpen(false)}
                onCreate={handleCreateFund}
            />

            <AllocateFundModal
                key={`allocate-${selectedFund?.id ?? "none"}`}
                fund={fundAction === "allocate" ? selectedFund : null}
                availableBalance={availableBalance}
                onClose={() => {
                    setSelectedFund(null);
                    setFundAction(null);
                }}
                onAllocate={handleAllocateFund}
            />

            <ReleaseFundModal
                key={`release-${selectedFund?.id ?? "none"}`}
                fund={fundAction === "release" ? selectedFund : null}
                onClose={() => {
                    setSelectedFund(null);
                    setFundAction(null);
                }}
                onRelease={handleReleaseFund}
            />

            <DeleteFundModal
                key={`delete-${selectedFund?.id ?? "none"}`}
                fund={fundAction === "delete" ? selectedFund : null}
                onClose={() => {
                    setSelectedFund(null);
                    setFundAction(null);
                }}
                onDelete={handleDeleteFund}
            />


        </main >

    );

}




