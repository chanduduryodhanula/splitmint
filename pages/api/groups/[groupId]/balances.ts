
import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Group from '@/models/Group';
import Expense from '@/models/Expense';
import { calculateGroupBalances } from '@/lib/balance';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    // 1. Connect
    await connectDB();

    // 2. Auth
    const user = await requireAuth(req, res);
    if (!user) return;

    const { groupId } = req.query;

    if (req.method !== 'GET') {
        res.setHeader('Allow', ['GET']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }

    if (!groupId) {
        return res.status(400).json({ error: 'Group ID is required' });
    }

    try {
        // 3. Fetch Group (for participants)
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        // Ensure user is participant
        const isParticipant = group.participants.some(
            (p: any) => p.userId.toString() === user._id.toString()
        );
        if (!isParticipant) {
            return res.status(403).json({ error: 'Not authorized for this group' });
        }

        // 4. Fetch Expenses
        const expenses = await Expense.find({ groupId });

        // 5. Calculate Balances
        const result = calculateGroupBalances(expenses, group.participants);

        return res.status(200).json(result);

    } catch (error) {
        console.error('Balance API Error:', error);
        return res.status(500).json({ error: 'Failed to calculate balances' });
    }
}
