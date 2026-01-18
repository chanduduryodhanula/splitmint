import mongoose, { Schema, Document } from 'mongoose';

/**
 * Group Model
 *
 * - Max 3 participants + creator (4 total)
 * - Creator must be part of participants
 */

export interface IParticipant {
  _id?: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  color?: string;
  avatar?: string;
}

export interface IGroup extends Document {
  name: string;
  createdBy: mongoose.Types.ObjectId;
  participants: IParticipant[];
  createdAt: Date;
  updatedAt: Date;
}

const ParticipantSchema = new Schema<IParticipant>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  color: {
    type: String,
    default: '#3B82F6',
  },
  avatar: {
    type: String,
  },
});

const GroupSchema = new Schema<IGroup>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participants: {
      type: [ParticipantSchema],
      required: true,
      validate: [
        {
          validator: function (participants: IParticipant[]) {
            return participants.length > 0;
          },
          message: 'Group must have at least one participant',
        },
        {
          validator: function (participants: IParticipant[]) {
            return participants.length <= 4;
          },
          message: 'A group can have maximum 4 participants (including creator)',
        },
        {
          validator: function (participants: IParticipant[]) {
            const creatorId = this.createdBy?.toString();
            return participants.some(
              (p) => p.userId.toString() === creatorId
            );
          },
          message: 'Creator must be included as a participant',
        },
      ],
    },
  },
  { timestamps: true }
);

// Helpful indexes
GroupSchema.index({ createdBy: 1 });
GroupSchema.index({ 'participants.userId': 1 });

export default mongoose.models.Group ||
  mongoose.model<IGroup>('Group', GroupSchema);
