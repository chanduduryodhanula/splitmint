# SplitMint - Architecture Overview

## High-Level Architecture

```
┌─────────────────┐
│   React UI      │  ← Frontend (Next.js Pages/Components)
│   (Next.js)     │
└────────┬────────┘
         │
         │ HTTP Requests
         │
┌────────▼────────┐
│   API Routes    │  ← Backend (Next.js API Routes)
│   (/api/*)      │
└────────┬────────┘
         │
         │ Mongoose ODM
         │
┌────────▼────────┐
│    MongoDB      │  ← Database
│                 │
└─────────────────┘
```

## Technology Stack

- **Frontend**: Next.js with React (functional components)
- **Backend**: Next.js API Routes (serverless functions)
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT tokens stored in HTTP-only cookies
- **Deployment**: Vercel (supports Next.js out of the box)

## Data Flow

1. User interacts with React component
2. Component calls API route via `fetch()`
3. API route validates request, interacts with MongoDB via Mongoose
4. Response sent back to component
5. Component updates UI

## Key Design Decisions

1. **Next.js API Routes**: No separate Express server needed, simpler deployment
2. **JWT in HTTP-only cookies**: Secure, no manual token management in frontend
3. **MongoDB with Mongoose**: Schema validation, easy relationships
4. **Server-side session validation**: Each API call validates JWT
5. **Balance calculation on-the-fly**: Recalculate when expenses change

## Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  email: String (unique, required),
  password: String (hashed, required),
  name: String (required),
  createdAt: Date
}
```

### Groups Collection
```javascript
{
  _id: ObjectId,
  name: String (required),
  createdBy: ObjectId (ref: User),
  participants: [
    {
      userId: ObjectId (ref: User),
      name: String,
      color: String (optional),
      avatar: String (optional)
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

### Expenses Collection
```javascript
{
  _id: ObjectId,
  groupId: ObjectId (ref: Group),
  amount: Number (required),
  description: String (required),
  date: Date (required),
  paidBy: ObjectId (ref: User),
  splitType: String (enum: ['equal', 'custom', 'percentage']),
  splits: [
    {
      userId: ObjectId (ref: User),
      amount: Number,
      percentage: Number (if percentage split)
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

## API Routes Structure

- `/api/auth/signup` - User registration
- `/api/auth/login` - User login
- `/api/auth/logout` - User logout
- `/api/auth/me` - Get current user
- `/api/groups` - CRUD for groups
- `/api/groups/[id]/expenses` - Expenses for a group
- `/api/expenses` - CRUD for expenses
- `/api/groups/[id]/balances` - Calculate balances for a group

## Balance Calculation Logic

1. For each expense in a group:
   - Identify who paid (paidBy)
   - Identify who should pay (splits array)
   - Create debt entries: each split participant owes paidBy their split amount

2. Net balance per user:
   - Sum of all amounts owed TO them (they paid for others)
   - Subtract all amounts they owe TO others
   - Result: positive = others owe them, negative = they owe others

3. Settlement suggestions:
   - Find users with positive balances (owed money)
   - Find users with negative balances (owe money)
   - Match them up to minimize transactions
