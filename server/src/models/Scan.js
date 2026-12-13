import mongoose from 'mongoose';

const scanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['url', 'message', 'file', 'website'], required: true },
    target: { type: String, required: true, maxlength: 300 },
    score: { type: Number, min: 0, max: 100, required: true },
    verdict: { type: String, enum: ['safe', 'suspicious', 'dangerous'], required: true },
    aiProbability: Number,
    findings: [{ _id: false, severity: String, title: String, detail: String }],
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

export default mongoose.model('Scan', scanSchema);
