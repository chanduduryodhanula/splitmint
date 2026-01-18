import mongoose, { Schema, Document } from 'mongoose';

/**
 * Expense Model
 * 
 * Represents a single expense within a group.
 * Supports three split types: equal, custom amounts, or percentages.
 */

export interface IExpenseSplit {
  userId: mongoose.Types.ObjectId;
  amount: number;
  percentage?: number; // Only for percentage split type
}

export interface IExpense extends Document {
  groupId: mongoose.Types.ObjectId;
  amount: number;
  description: string;
  date: Date;
  paidBy: mongoose.Types.ObjectId;
  splitType: 'equal' | 'custom' | 'percentage';
  splits: IExpenseSplit[];
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSplitSchema = new Schema<IExpenseSplit>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100,
    },
  },
  { _id: false }
);

const ExpenseSchema = new Schema<IExpense>(
  {
    groupId: {
      type: Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: 0.01,
    },
    description: {
      type: String,
      required: [true, 'Expense description is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Expense date is required'],
      default: Date.now,
    },
    paidBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    splitType: {
      type: String,
      enum: ['equal', 'custom', 'percentage'],
      required: true,
    },
    splits: {
      type: [ExpenseSplitSchema],
      required: true,
      validate: {
        validator: function (splits: IExpenseSplit[]) {
          if (splits.length === 0) return false;
          
          // For percentage splits, sum should be close to 100%
          if (this.splitType === 'percentage') {
            const totalPercentage = splits.reduce((sum, split) => sum + (split.percentage || 0), 0);
            return Math.abs(totalPercentage - 100) < 0.01; // Allow small rounding errors
          }
          
          // For custom and equal splits, sum should equal expense amount
          const totalAmount = splits.reduce((sum, split) => sum + split.amount, 0);
          return Math.abs(totalAmount - this.amount) < 0.01; // Allow small rounding errors
        },
        message: 'Split amounts must equal the expense amount',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster queries
ExpenseSchema.index({ groupId: 1, date: -1 });
ExpenseSchema.index({ paidBy: 1 });

export default mongoose.models.Expense || mongoose.model<IExpense>('Expense', ExpenseSchema);
