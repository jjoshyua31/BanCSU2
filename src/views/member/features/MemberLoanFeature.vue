<script setup lang="ts">
import { inject, ref } from "vue";

const { bank, amount, purpose, term, applyLoan } = inject<any>(
    "bankingFeatureContext",
)!;

const selectedLoanId = ref<number | null>(null);
const repaymentAmount = ref("");
const repaymentPin = ref("");
const repaymentError = ref("");
const repaymentMessage = ref("");

const myLoans = () =>
    bank.loans.filter((loan: any) => loan.userId === bank.currentUser?.id);

function openLoan(loan: any) {
    selectedLoanId.value = selectedLoanId.value === loan.id ? null : loan.id;

    repaymentAmount.value = "";
    repaymentPin.value = "";
    repaymentError.value = "";
    repaymentMessage.value = "";
}

function payLoan(loan: any) {
    repaymentError.value = "";
    repaymentMessage.value = "";

    const amountInCents = Math.round(Number(repaymentAmount.value) * 100);

    if (!Number.isSafeInteger(amountInCents) || amountInCents <= 0) {
        repaymentError.value = "Enter a valid payment amount.";
        return;
    }

    if (!/^\d{6}$/.test(repaymentPin.value)) {
        repaymentError.value = "Enter your 6-digit transaction PIN.";
        return;
    }

    const success = bank.repayLoan(loan.id, amountInCents, repaymentPin.value);

    if (!success) {
        repaymentError.value =
            "Payment failed. Check your PIN, available balance, loan status, and payment amount.";
        return;
    }

    repaymentMessage.value = "Loan payment successful!";
    repaymentAmount.value = "";
    repaymentPin.value = "";
    selectedLoanId.value = null;
}
</script>

<template>
    <section class="loan-page">
        <span class="pill">LOAN SERVICES</span>

        <h2>Apply for a loan</h2>

        <p class="muted">Apply for a loan or manage your approved loans.</p>

        <form @submit.prevent="applyLoan">
            <label>
                Loan amount (PHP)
                <input
                    v-model="amount"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    placeholder="Enter amount"
                />
            </label>

            <label>
                Purpose
                <select v-model="purpose">
                    <option>School expenses</option>
                    <option>Emergency</option>
                    <option>Small business</option>
                    <option>Personal needs</option>
                </select>
            </label>

            <label>
                Repayment term
                <select v-model="term">
                    <option value="3">3 months</option>
                    <option value="6">6 months</option>
                    <option value="12">12 months</option>
                    <option value="24">24 months</option>
                </select>
            </label>

            <div class="info-strip">
                Estimated monthly principal:
                {{
                    bank.money(
                        Math.round(
                            ((Number(amount) || 0) * 100) / Number(term),
                        ),
                    )
                }}
                (excludes interest and fees).
            </div>

            <button class="btn primary full" type="submit">
                Submit loan application
            </button>
        </form>

        <h3 class="subheading">My Loans & Applications</h3>

        <div v-for="loan in myLoans()" :key="loan.id" class="list-row">
            <div>
                <strong>{{ bank.money(loan.principal) }}</strong>

                <small>
                    {{ loan.purpose }} · {{ loan.termMonths }} months
                </small>

                <small>
                    Outstanding balance:
                    {{ bank.money(Math.max(0, loan.principal - loan.paid)) }}
                </small>
            </div>

            <div class="loan-actions">
                <span class="status" :class="String(loan.status).toLowerCase()">
                    {{ loan.status }}
                </span>

                <button
                    v-if="
                        ['Approved', 'Active'].includes(loan.status) &&
                        loan.paid < loan.principal
                    "
                    class="btn secondary"
                    type="button"
                    @click="openLoan(loan)"
                >
                    {{
                        selectedLoanId === loan.id ? "Close" : "View Loan / Pay"
                    }}
                </button>

                <span
                    v-else-if="loan.status === 'Paid'"
                    class="status completed"
                >
                    Paid in Full
                </span>

                <small v-else-if="loan.status === 'Pending'">
                    Waiting for admin approval
                </small>

                <small v-else-if="loan.status === 'Rejected'">
                    This application was rejected.
                </small>
            </div>

            <form
                v-if="selectedLoanId === loan.id"
                class="loan-repayment-form"
                @submit.prevent="payLoan(loan)"
            >
                <h3>Repay Loan</h3>

                <p>
                    Outstanding balance:
                    <strong>
                        {{
                            bank.money(Math.max(0, loan.principal - loan.paid))
                        }}
                    </strong>
                </p>

                <label>
                    Payment amount (PHP)
                    <input
                        v-model="repaymentAmount"
                        type="number"
                        min="0.01"
                        :max="Math.max(0, loan.principal - loan.paid) / 100"
                        step="0.01"
                        required
                        placeholder="Enter payment amount"
                    />
                </label>

                <label>
                    Transaction PIN
                    <input
                        v-model="repaymentPin"
                        type="password"
                        inputmode="numeric"
                        minlength="6"
                        maxlength="6"
                        pattern="[0-9]{6}"
                        autocomplete="off"
                        required
                        placeholder="Enter 6-digit PIN"
                    />
                </label>

                <p v-if="repaymentError" class="error-text">
                    {{ repaymentError }}
                </p>

                <p v-if="repaymentMessage" class="success-text">
                    {{ repaymentMessage }}
                </p>

                <button class="btn primary full" type="submit">
                    Confirm Loan Payment
                </button>

                <small class="muted">
                    Demo default PIN: 123456, unless you changed it.
                </small>
            </form>
        </div>

        <p v-if="myLoans().length === 0" class="muted">
            You don't have any loan applications yet.
        </p>
    </section>
</template>
