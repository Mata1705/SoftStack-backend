const mongoose = require('mongoose')

const BlogPostSchema = new mongoose.Schema(
  {
    title:    { type: String, required: true },
    subtitle: { type: String },
    content:  { type: String, required: true },
    imageUrl: { type: String },
    author:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
)

BlogPostSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString()
    delete ret._id
    delete ret.__v
    return ret
  },
})

module.exports = mongoose.model('BlogPost', BlogPostSchema)