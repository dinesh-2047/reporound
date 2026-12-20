import mongoose, { Schema, type Model } from 'mongoose'
export const collections = [
  'User',
  'Challenge',
  'Repository',
  'ChallengeVersion',
  'TestCase',
  'AssessmentSession',
  'Submission',
  'AIConversation',
  'ActivityEvent',
  'WorkspaceSnapshot',
  'Bookmark',
  'Achievement',
  'Rate',
] as const
export type Kind = (typeof collections)[number]
type Row = { key: string; owner: string; value: unknown; revision: number; expiresAt?: Date }
export function model(kind: Kind): Model<Row> {
  if (mongoose.models[kind]) return mongoose.models[kind] as Model<Row>
  const schema = new Schema<Row>(
    {
      key: { type: String, required: true, unique: true, maxlength: 200 },
      owner: { type: String, index: true },
      value: { type: Schema.Types.Mixed, required: true },
      revision: { type: Number, min: 0, default: 0 },
      expiresAt: Date,
    },
    { timestamps: true, minimize: false, strict: 'throw' },
  )
  schema.index({ owner: 1, createdAt: -1 })
  schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  if (kind === 'Submission' || kind === 'AssessmentSession')
    schema.index({ 'value.slug': 1, 'value.start': -1 })
  return mongoose.model<Row>(kind, schema)
}
