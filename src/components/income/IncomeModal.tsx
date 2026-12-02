import { createIncome } from "@/lib/incomeApi";
import { createTransactions } from "@/lib/transactionApi";
import { Fund } from "@/types/fund";
import { createIncomes } from "@/lib/incomeApi";
import { useEffect, useState } from "react";
import { CreateIncomeRequest } from "@/types/Income";

type IncomeModalProps = {

  // Function used to close the modal.
  onClose: () => void;
  //Function to update on success  
  onSaveSuccess: () => void;
  funds: Fund[];
};

type TempIncome = CreateIncomeRequest & {
  id: string;
};

// Main bills modal component.
export default function IncomeModal({
  onClose,
  onSaveSuccess,
  funds,
}: IncomeModalProps) {


  const [incomeType, setIncomeType] = useState<"ONE_TIME" | "RECURRING">("ONE_TIME");

  // Stores the list of incomes added in this modal.
  const [incomeList, setIncome] = useState<TempIncome[]>([]);

  // Stores what the user types for the new bill name.
  const [incomeCategory, setIncomeCategory] = useState("");

  // Stores what the user types for the new bill amount.
  // Keep it as a string because input values come from the browser as text.
  const [IncomeAmount, setIncomeAmount] = useState("");

  // Stores what the user types for the for the income name.
  const [incomeName, setIncomeName] = useState("");

  // Stores what the user types for the income date
  const [incomeDate, setIncomeDate] = useState(
    () => new Date().toLocaleDateString("en-CA")
  );

  const [description, setDescription] = useState("");

  const [intervalValue, setIntervalValue] = useState("1");
  const [intervalUnit, setIntervalUnit] = useState<"DAY" | "WEEK" | "MONTH" | "YEAR">("WEEK");

  // Stores validation errors shown to the user.
  const [error, setError] = useState("");

  // Stores the state when user clicks on save and the backend is processing
  const [isSavingIncomes, setIsSavingIncomes] = useState(false);
  const [saveError, setSaveError] = useState("");

  const [selectedFundId, setSelectedFundId] = useState<number | null>(null);

  const createTempId = () =>
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const today = new Date().toLocaleDateString("en-CA");


  const INCOME_CATEGORIES = [
    "Paycheck",
    "Investment Income",
    "Reimbursement",
    "Gift",
    "Business Income",
    "Other",
  ] as const;

  const handleRemoveIncome = (id: string) => {
    setIncome((incomeList) =>
      incomeList.filter((income) => income.id !== id)
    );
  };


  return (

    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-[1px]">

      {/* Main modal container */}
      <div className="flex h-[100vh] max-h-[100vh] w-full max-w-4xl flex-col rounded-2xl bg-white p-6 shadow-xl">

        {/* Header section */}
        <div className="mb-5 flex items-start justify-between">

          {/* Modal title + description */}
          <div>

            <h2 className="text-xl font-semibold text-slate-900">
              Income
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Add your income list. We’ll show the list on your dashboard.
            </p>
          </div>

          {/* Close/X button */}
          <button
            type="button"
            onClick={onClose}
            disabled={false}
            className={`text-xl
            ${false
                ? "cursor-not-allowed opacity-50"
                : "text-slate-400 hover:text-slate-700"
              }`}
          >
            ✕
          </button>
        </div>

        {/* Inline bill creation form */}

        <div className="rounded-2xl border border-slate-200 p-4 shadow-sm">

          {/* Small section title */}
          <h3 className="text-base font-semibold text-slate-900">
            Add a new Income
          </h3>

          <div className="mt-4 flex items-center gap-6">

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="incomeType"
                value="RECURRING"
                checked={incomeType === "RECURRING"}
                onChange={() => setIncomeType("RECURRING")}
                className="accent-green-600"
              />
              Recurring
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="incomeType"
                value="ONE_TIME"
                checked={incomeType === "ONE_TIME"}
                onChange={() => setIncomeType("ONE_TIME")}
                className="accent-green-600"
              />
              One-time
            </label>
          </div>

          {/* Responsive grid for the bill inputs */}
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1.5fr_1fr_1fr_auto]">

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Name <span className="text-red-500">*</span>
              </label>

              <input
                type="text"
                placeholder="e.g. Company name"
                value={incomeName}
                onChange={(event) => setIncomeName(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />

            </div>

            {/* Bill name input */}
            <div>

              <label className="block text-sm font-medium text-slate-700">
                Source <span className="text-red-500">*</span>
              </label>

              <select
                value={incomeCategory}
                onChange={(e) => setIncomeCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200"
              >
                <option value="">Select source</option>

                {INCOME_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

            </div>

            {/* Income amount input */}
            <div>

              <label className="block text-sm font-medium text-slate-700">
                Amount <span className="text-red-500">*</span>
              </label>

              <input
                type="number"
                placeholder="0.00"
                value={IncomeAmount}
                onChange={(event) => setIncomeAmount(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200"
              />
            </div>

            {/* Date received*/}
            <div>

              <label className="block text-sm font-medium text-slate-700">
                Income date <span className="text-red-500">*</span>
              </label>

              <input
                type="date"

                // Restricts values between 1 and 31.
                min="1"
                max={incomeType === "ONE_TIME" ? today : undefined}
                value={incomeDate}
                onChange={(e) => setIncomeDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm
             focus:border-green-500 focus:outline-none focus:ring-2
             focus:ring-green-200"


              />
            </div>

            {incomeType === "ONE_TIME" && (
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Fund
                </label>

                <select
                  value={selectedFundId ?? ""}
                  onChange={(e) =>
                    setSelectedFundId(
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200"
                >
                  <option value="">Main balance</option>

                  {funds.map((fund) => (
                    <option key={fund.id} value={fund.id}>
                      {fund.name}
                    </option>
                  ))}
                </select>
              </div>
            )}



            <div>


              <div className="mt-1 flex gap-2">

              </div>


            </div>



            {/* Description + Add income */}
            <div className="md:col-span-4">


              <div className="md:col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {incomeType === "RECURRING" && (
                  <div className="md:col-span-12 flex flex-wrap gap-4">
                    <div className="w-32">
                      <label className="block text-sm font-medium text-slate-700">
                        Repeat every <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={intervalValue}
                        onChange={(e) => setIntervalValue(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200"
                      />
                    </div>

                    <div className="w-32">
                      <label className="block text-sm font-medium text-slate-700">
                        Interval <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={intervalUnit}
                        onChange={(e) =>
                          setIntervalUnit(e.target.value as "DAY" | "WEEK" | "MONTH" | "YEAR")
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-200"
                      >
                        <option value="DAY">Days</option>
                        <option value="WEEK">Weeks</option>
                        <option value="MONTH">Months</option>
                        <option value="YEAR">Years</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Description + Add Income */}
                <div className="md:col-span-12">
                  <label className="block text-sm font-medium text-slate-700">
                    Description
                  </label>

                  <div className="mt-1 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                    <textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="e.g. Bi-Weekly paycheck"
                      rows={2}
                      maxLength={255}
                      className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 md:col-span-9"
                    />

                    <button
                      type="button"
                      onClick={handleAddIncome}
                      className="w-full rounded-xl bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700 md:col-span-3"
                    >
                      Add income
                    </button>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-3 text-sm font-medium text-red-600">
            {error}
          </p>
        )}
        <div className="mt-6">
          <h3 className="text-base font-semibold text-slate-900">
            Your Income list
          </h3>
        </div>



        <div className="min-h-32 flex-1 overflow-y-auto pr-1">

          {/* Bills list section */}
          <div className="mt-4 mb-2">


            {incomeList.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No Income added yet.
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {incomeList.map((income) => (
                  <div
                    key={income.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{income.category}</p>
                    </div>

                    <p className="mt-1 text-xs text-slate-500">
                      {income.incomeType === "RECURRING"
                        ? `Every ${income.intervalValue} ${income.intervalUnit?.toLowerCase()}(s) • Starts ${income.date}`
                        : `One-time • ${income.date}`}
                    </p>

                    <p className="font-semibold text-slate-900">
                      {"$" + income.amount}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRemoveIncome(income.id)}
                      disabled={isSavingIncomes}
                      className="text-sm font-medium text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Bottom action buttons */}
        <div className="mt-6 flex justify-end gap-3">

          {isSavingIncomes && (
            <p className="mt-4 text-sm font-medium text-blue-600">
              Saving your Incomes... Please wait.
            </p>
          )}

          {/* Cancel button */}
          <button
            type="button"
            onClick={onClose}
            disabled={isSavingIncomes}
            className={`rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium ${isSavingIncomes
              ? "cursor-not-allowed opacity-50"
              : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            Cancel
          </button>

          {/* Save income button */}


          {saveError && (
            <p className="mt-4 text-sm font-medium text-red-600">
              {saveError}
            </p>
          )}
          <button
            type="button"
            onClick={handleSaveIncomes}
            disabled={isSavingIncomes || incomeList.length === 0}
            className={`rounded-xl bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700     ${isSavingIncomes
              ? "cursor-not-allowed opacity-50"
              : "text-white hover:text-white"
              }`}
          >
            {isSavingIncomes ? "Saving..." : "Save income records"}
          </button>

        </div>
      </div>
    </div>
  );

  // Adds the typed income into the bills list.
  function handleAddIncome() {
    if (
      !incomeName.trim() ||
      !incomeCategory.trim() ||
      !IncomeAmount.trim() ||
      !incomeDate
    ) {
      setError("Please fill out all required fields.");
      return;
    }

    const amount = Number(IncomeAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }

    if (
      incomeType === "RECURRING" &&
      (!Number.isInteger(Number(intervalValue)) || Number(intervalValue) < 1)
    ) {
      setError("Repeat interval must be a positive whole number.");
      return;
    }

    setError("");

    const id = createTempId();

    const newIncome: TempIncome = {
      id: createTempId(),
      incomeType,
      name: incomeName.trim(),
      category: incomeCategory.trim(),
      description,
      amount: Number(IncomeAmount),
      date: incomeDate,
      fundId: incomeType === "ONE_TIME" ? selectedFundId : null,
      ...(incomeType === "RECURRING" && {
        intervalValue: Number(intervalValue),
        intervalUnit,
      }),
    };

    setIncome(previous => [...previous, newIncome]);

    setIncomeName("");
    setIncomeAmount("");
    setIncomeCategory("");
    setDescription("");
  }

  // Saving incomes to the backend


  async function handleSaveIncomes() {
    try {
      setIsSavingIncomes(true);
      setSaveError("");

      const incomes: CreateIncomeRequest[] = incomeList.map(
        ({ id, ...income }) => income
      );

      await createIncomes(incomes);

      onSaveSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to save income:", error);
      setSaveError("Could not save income. " + error);
    } finally {
      setIsSavingIncomes(false);
    }
  }

}