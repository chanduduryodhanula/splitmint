
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Expense from '@/models/Expense';
import Group from '@/models/Group';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    // 1. Connect to DB
    await connectDB();

    // 2. Authentication check
    const user = await requireAuth(req, res);
    if (!user) return; // Response handled in requireAuth

    const { method } = req;

    if (method === 'GET') {
        // GET /api/expenses?groupId=<id>
        const { groupId } = req.query;

        if (!groupId) {
            return res.status(400).json({ error: 'Group ID is required' });
        }

        try {
            const expenses = await Expense.find({ groupId })
                .sort({ date: -1 })
                .populate('paidBy', 'name email')
                .populate('splits.userId', 'name email');

            return res.status(200).json(expenses);
        } catch (error) {
            console.error('Error fetching expenses:', error);
            return res.status(500).json({ error: 'Failed to fetch expenses' });
        }

    } else if (method === 'POST') {
        // POST /api/expenses
        try {
            // 1. Get minimal fields
            const { groupId, description, amount } = req.body;

            // Allow overriding these, but default to auto-derived
            let { paidBy, splitType, splits } = req.body;

            // 2. Validation
            if (!groupId || !description || !amount) {
                return res.status(400).json({ error: 'Missing required fields: groupId, description, amount' });
            }

            // Default paidBy to current user if not sent
            if (!paidBy) {
                paidBy = user._id;
            }

            // 3. Logic: If no splits provided, calculate "EQUAL" split server-side
            if (!splits || splits.length === 0) {
                // Fetch group to get participants
                const group = await Group.findById(groupId);
                if (!group) {
                    return res.status(404).json({ error: 'Group not found' });
                }

                const participants = group.participants;
                if (!participants || participants.length === 0) {
                    return res.status(400).json({ error: 'Group has no participants' });
                }

                // Set splitType
                splitType = 'equal';

                // Calculate Equal Split
                const count = participants.length;
                const totalAmount = parseFloat(amount);
                const share = Math.floor((totalAmount * 100) / count) / 100;
                let remainder = totalAmount - (share * count);
                remainder = Math.round(remainder * 100) / 100;

                splits = participants.map((p: any, index: number) => {
                    let splitAmount = share;
                    if (index === 0) {
                        splitAmount += remainder; // First person takes remainder
                        splitAmount = parseFloat(splitAmount.toFixed(2));
                    }
                    return {
                        userId: p.userId,
                        amount: splitAmount
                    };
                });
            }

            // 4. Create Expense
            const expense = await Expense.create({
                groupId,
                description,
                amount,
                paidBy,
                splitType: splitType || 'equal',
                splits,
                date: new Date()
            });

            return res.status(201).json(expense);
        } catch (error: any) {
            console.error('Error creating expense:', error);
            return res.status(500).json({ error: error.message || 'Failed to create expense' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        return res.status(405).end(`Method ${method} Not Allowed`);
    }
}
