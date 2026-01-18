import type { NextApiRequest, NextApiResponse } from 'next';
import connectDB from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';

/**
 * GET /api/auth/me
 * 
 * Returns the currently authenticated user.
 * 
 * Returns:
 * - user: { id, email, name } (without password)
 * - 401 if not authenticated
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Connect to database
    await connectDB();

    // Get current user
    const user = await getCurrentUser(req);

    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Return user without password
    res.status(200).json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error('Me endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
