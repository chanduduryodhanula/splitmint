# SplitMint - Expense Sharing App

A full-stack expense sharing application built with Next.js (Pages Router), MongoDB, and Mongoose. Allows users to create groups, add expenses, and split costs.

## Tech Stack

- **Frontend/Backend Framework**: Next.js (Pages Router)
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) stored in HTTP-only cookies
- **Styling**: Vanilla CSS-in-JS (Inline Styles)
- **Language**: TypeScript

## Features

- **User Authentication**: Signup, Login, Logout using secure HTTP-only cookies.
- **Group Management**: Create and view groups.
- **Expense Tracking**: Add expenses to groups with descriptions and amounts.
- **Split Logic**: Supports equal splits among group participants.
- **Dashboard**: Interactive dashboard to manage groups and expenses.
- **API**: RESTful API endpoints for Auth, Groups, and Expenses.

## Folder Structure

```
├── lib/
│   ├── auth.ts          # JWT authentication utilities
│   ├── balance.ts       # Balance calculation logic
│   └── mongodb.ts       # MongoDB connection helper
├── models/
│   ├── Expense.ts       # Expense Mongoose model
│   ├── Group.ts         # Group Mongoose model
│   └── User.ts          # User Mongoose model
├── pages/
│   ├── api/             # API Routes
│   │   ├── auth/        # Auth endpoints
│   │   ├── expenses/    # Expense endpoints
│   │   └── groups/      # Group endpoints
│   ├── dashboard.tsx    # Main user dashboard
│   └── index.tsx        # Landing/Login page
└── public/
```

## Setup & Running Locally

1. **Prerequisites**: Node.js installed and a MongoDB instance (local or Atlas).

2. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd project
   ```

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Environment Variables**:
   Create a `.env.local` file in the root directory:
   ```env
   MONGODB_URI=mongodb://localhost:27017/splitmint
   JWT_SECRET=your_super_secret_key
   ```

5. **Run Development Server**:
   ```bash
   npm run dev
   ```

6. **Access the App**:
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Assumptions & Limitations

- **Split Logic**: The current UI supports "Equal Split" only. The backend `Expense` model supports 'custom' and 'percentage', but the UI implementation is minimal for this iteration.
- **Authentication**: Tokens expire in 7 days. There is no refresh token mechanism implemented for simplicity.
- **Validation**: Basic validation is performed. In a production app, more robust validation (e.g., Zod) would be recommended.
- **UI**: Minimalist design using standard HTML elements and inline styles.

## API Endpoints

- `GET /api/auth/me`: Get current user
- `POST /api/groups`: Create new group
- `GET /api/groups`: List user's groups
- `POST /api/expenses`: Create expense
- `GET /api/expenses?groupId=<id>`: List group expenses

