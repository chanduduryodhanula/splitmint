
/**
 * Balance Calculation Engine
 * 
 * 1. Calculates breakdown per user (Paid, Share, Net Balance).
 * 2. Generates settlement instructions (Who pays whom).
 */

interface Split {
    userId: string | any;
    amount: number;
}

interface Expense {
    paidBy: string | any; // ObjectId or populated object
    amount: number;
    splits: Split[];
}

interface Participant {
    userId: string | any;
    name: string;
}

export interface UserBalance {
    userId: string;
    name: string;
    paid: number;
    share: number; // what they consumed/should pay
    balance: number; // net: paid - share. (+ = receive, - = owe)
}

export interface Settlement {
    from: string; // payer name
    fromId: string;
    to: string;   // receiver name
    toId: string;
    amount: number;
}

export function calculateGroupBalances(
    expenses: Expense[],
    participants: Participant[]
): { users: UserBalance[], settlements: Settlement[] } {

    // 1. Initialize maps
    const paidMap: Record<string, number> = {};
    const shareMap: Record<string, number> = {};
    const nameMap: Record<string, string> = {};

    participants.forEach(p => {
        const pid = p.userId.toString();
        paidMap[pid] = 0;
        shareMap[pid] = 0;
        nameMap[pid] = p.name;
    });

    // 2. Process Expenses
    expenses.forEach((expense) => {
        // Handle paidBy (could be object or ID)
        const payerId = typeof expense.paidBy === 'object'
            ? expense.paidBy._id.toString()
            : expense.paidBy.toString();

        // Add to paid amount
        paidMap[payerId] = (paidMap[payerId] || 0) + expense.amount;

        // Add to share (owes) amount
        expense.splits.forEach(split => {
            const debtorId = split.userId.toString();
            shareMap[debtorId] = (shareMap[debtorId] || 0) + split.amount;
        });
    });

    // 3. Calculate Net Balances
    const users: UserBalance[] = participants.map(p => {
        const pid = p.userId.toString();
        const paid = paidMap[pid] || 0;
        const share = shareMap[pid] || 0;
        const balance = paid - share;

        return {
            userId: pid,
            name: p.name,
            paid: Number(paid.toFixed(2)),
            share: Number(share.toFixed(2)),
            balance: Number(balance.toFixed(2))
        };
    });

    // 4. Generate Settlements (Greedy Algorithm)
    const settlements: Settlement[] = [];

    // Separate into debtors (-) and creditors (+)
    let debtors = users
        .filter(u => u.balance < -0.01)
        .sort((a, b) => a.balance - b.balance); // Ascending (most negative first)

    let creditors = users
        .filter(u => u.balance > 0.01)
        .sort((a, b) => b.balance - a.balance); // Descending (most positive first)

    // Mutable copies for calculation
    // We just need the values, but objects are cleaner
    debtors = JSON.parse(JSON.stringify(debtors));
    creditors = JSON.parse(JSON.stringify(creditors));

    let i = 0; // debtor index
    let j = 0; // creditor index

    while (i < debtors.length && j < creditors.length) {
        const debtor = debtors[i];
        const creditor = creditors[j];

        // Amount to settle is min(abs(debtor_balance), creditor_balance)
        const amount = Math.min(Math.abs(debtor.balance), creditor.balance);

        // Round to 2 decimals
        const settledAmount = Number(amount.toFixed(2));

        if (settledAmount > 0) {
            settlements.push({
                from: debtor.name,
                fromId: debtor.userId,
                to: creditor.name,
                toId: creditor.userId,
                amount: settledAmount
            });
        }

        // Adjust balances
        debtor.balance += settledAmount;
        creditor.balance -= settledAmount;

        // Move pointers if settled (close to 0)
        if (Math.abs(debtor.balance) < 0.01) i++;
        if (Math.abs(creditor.balance) < 0.01) j++;
    }

    return { users, settlements };
}
