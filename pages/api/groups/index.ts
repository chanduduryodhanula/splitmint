import { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import { requireAuth } from '@/lib/auth';
import Group from '@/models/Group';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    // 1. Connect to DB
    await connectDB();

    // 2. Auth check
    const user = await requireAuth(req, res);
    if (!user) return; // Response handled in requireAuth

    const { method } = req;

    if (method === 'GET') {
        // GET /api/groups
        // Fetch groups where the user is a participant
        try {
            // Find groups where participants.userId matches the current user's ID
            const groups = await Group.find({
                'participants.userId': user._id
            })
                .sort({ createdAt: -1 }) // Newest first
                .limit(50); // Optional safety limit

            return res.status(200).json(groups);
        } catch (error) {
            console.error('Error fetching groups:', error);
            return res.status(500).json({ error: 'Failed to fetch groups' });
        }

    } else if (method === 'POST') {
        // POST /api/groups
        try {
            const { name } = req.body;

            if (!name) {
                return res.status(400).json({ error: 'Group name is required' });
            }

            // 3. Prepare Group Data
            // IMPORTANT: Model requires creator to be in participants
            const groupData = {
                name,
                createdBy: user._id,
                participants: [
                    {
                        userId: user._id,
                        name: user.name,
                        // email removed as it is not in schema
                        // checking model again in mind... 
                        // ParticipantSchema had: userId, name, color, avatar.
                        // It did NOT have email.
                        // I should provide name (string) and userId (ObjectId)
                        // I can use a default color if I want or let default kick in.
                    }
                ]
            };

            const group = await Group.create(groupData);

            return res.status(201).json(group);
        } catch (error: any) {
            console.error('Error creating group:', error);

            // Handle Mongoose Validation Errors nicely
            if (error.name === 'ValidationError') {
                const messages = Object.values(error.errors).map((err: any) => err.message);
                return res.status(400).json({ error: messages.join(', ') });
            }

            return res.status(500).json({ error: 'Failed to create group' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        return res.status(405).end(`Method ${method} Not Allowed`);
    }
}
