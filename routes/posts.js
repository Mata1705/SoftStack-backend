const express = require('express')
const multer = require('multer')
const mongoose = require('mongoose')
const BlogPost = require('../models/BlogPost')
const { auth } = require('../middleware/auth')
const { cloudinary } = require('../config/cloudinary')

const router = express.Router()

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })

function uploadImageToCloudinary(file) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'fullstackblog', resource_type: 'image' },
      (err, result) => {
        if (err) return reject(err)
        resolve(result.secure_url)
      }
    )
    stream.end(file.buffer)
  })
}

router.get('/', async (_req, res) => {
  const posts = await BlogPost.find().populate('author', 'username email').sort({ createdAt: -1 }).lean()
  const normalized = posts.map(p => ({ ...p, id: p._id.toString(), _id: undefined, __v: undefined }))
  res.json(normalized)
})

router.get('/:id', async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ error: 'Not found' })
  const post = await BlogPost.findById(id).populate('author', 'username email').lean()
  if (!post) return res.status(404).json({ error: 'Not found' })
  const normalized = { ...post, id: post._id.toString(), _id: undefined, __v: undefined }
  res.json(normalized)
})

router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { title, subtitle, content } = req.body || {}
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required' })
    let imageUrl = req.body.imageUrl || null
    if (req.file) {
      imageUrl = await uploadImageToCloudinary(req.file)
    }
    const doc = await BlogPost.create({
      title,
      subtitle,
      content,
      imageUrl,
      author: req.user.sub,
    })
    const saved = await doc.populate('author', 'username email')
    res.status(201).json(saved.toJSON())
  } catch (e) {
    res.status(400).json({ error: 'Failed to create post' })
  }
})

router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ error: 'Not found' })
    const patch = { ...req.body }
    if (req.file) {
      patch.imageUrl = await uploadImageToCloudinary(req.file)
    } else if (patch.image) {
      patch.imageUrl = patch.image
    }
    const updated = await BlogPost.findByIdAndUpdate(id, patch, { new: true }).populate('author', 'username email')
    if (!updated) return res.status(404).json({ error: 'Not found' })
    res.json(updated.toJSON())
  } catch (e) {
    res.status(400).json({ error: 'Failed to update post' })
  }
})

router.delete('/:id', auth, async (req, res) => {
  const { id } = req.params
  if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).json({ error: 'Not found' })
  const removed = await BlogPost.findByIdAndDelete(id)
  if (!removed) return res.status(404).json({ error: 'Not found' })
  res.status(204).end()
})

module.exports = router