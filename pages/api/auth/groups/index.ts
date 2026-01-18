import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '@/lib/mongodb';
import Group from '@/models/Group';
import { requireAuth } from '@/lib/auth';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    await dbConnect();

    // ✅ Use existing auth helper
    const user = await requireAuth(req, res);
    if (!user) return;

    // CREATE GROUP
    if (req.method === 'POST') {
      const { name } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Group name is required' });
      }

      const group = await Group.create({
        name: name.trim(),
        createdBy: user._id,
        participants: [
          {
            userId: user._id,
            name: user.name,
          },
        ],
      });

      return res.status(201).json(group);
    }

    // FETCH GROUPS
    if (req.method === 'GET') {
      const groups = await Group.find({ createdBy: user._id }).sort({
        createdAt: -1,
      });

      return res.status(200).json(groups);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Groups API error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
