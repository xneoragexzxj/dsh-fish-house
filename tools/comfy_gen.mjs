// 直接调 ComfyUI API：SDXL + HD Pixelized Art（新 LoRA）出图。
// 用法：node tools/comfy_gen.mjs "<prompt>" [seed] [lora_strength] [cfg]
import fs from 'node:fs'
import path from 'node:path'

const API = 'http://127.0.0.1:8188'
const OUT = 'D:/dsh-work/dsh-fish-house/scratch/comfy-test'
fs.mkdirSync(OUT, { recursive: true })

const prompt = process.argv[2] || 'p1x3l pixel art a round stone water basin filled with clear blue water, isometric view, single item, isolated, plain white background, game asset'
const seed = Number(process.argv[3] || 12345)
const strength = Number(process.argv[4] || 1.0)
const cfg = Number(process.argv[5] || 3)
const lora = process.argv[6] || 'pixel-V2-xl1024-v5a-0__p1x3l.safetensors'
const tag = process.argv[7] || 'a'

const workflow = {
  '4': {
    class_type: 'CheckpointLoaderSimple',
    inputs: { ckpt_name: 'sd_xl_base_1.0.safetensors' }
  },
  '10': {
    class_type: 'LoraLoader',
    inputs: {
      lora_name: lora,
      strength_model: strength,
      strength_clip: strength,
      model: ['4', 0],
      clip: ['4', 1]
    }
  },
  '5': {
    class_type: 'EmptyLatentImage',
    inputs: { width: 768, height: 768, batch_size: 1 }
  },
  '6': {
    class_type: 'CLIPTextEncode',
    inputs: { text: prompt, clip: ['10', 1] }
  },
  '7': {
    class_type: 'CLIPTextEncode',
    inputs: {
      text: 'text, watermark, blurry, deformed, depth of field, realistic, 3d render, smooth shading, gradient, antialiasing, multiple objects, scene, landscape, terrain, frame, border, photo',
      clip: ['10', 1]
    }
  },
  '3': {
    class_type: 'KSampler',
    inputs: {
      seed,
      steps: 20,
      cfg,
      sampler_name: 'euler_ancestral',
      scheduler: 'normal',
      denoise: 1,
      model: ['10', 0],
      positive: ['6', 0],
      negative: ['7', 0],
      latent_image: ['5', 0]
    }
  },
  '8': {
    class_type: 'VAEDecode',
    inputs: { samples: ['3', 0], vae: ['4', 2] }
  },
  '9': {
    class_type: 'SaveImage',
    inputs: { filename_prefix: `dshcmp-${tag}`, images: ['8', 0] }
  }
}

const res = await fetch(`${API}/prompt`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt: workflow, client_id: 'dsh-cmp' })
})
const body = await res.json()
if (!body.prompt_id) {
  console.error('提交失败:', JSON.stringify(body).slice(0, 500))
  process.exit(1)
}
const id = body.prompt_id
console.log('已提交, prompt_id =', id)

const t0 = Date.now()
while (Date.now() - t0 < 360000) {
  await new Promise((r) => setTimeout(r, 3000))
  const h = await (await fetch(`${API}/history/${id}`)).json()
  const entry = h[id]
  if (!entry) continue
  const imgs = entry.outputs?.['9']?.images || []
  if (!imgs.length) {
    console.error('没有输出图片; status =', JSON.stringify(entry.status).slice(0, 300))
    process.exit(1)
  }
  for (const im of imgs) {
    const url = `${API}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${im.type}`
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer())
    const f = path.join(OUT, `${tag}-${im.filename}`)
    fs.writeFileSync(f, buf)
    console.log('已保存', f, buf.length, 'bytes')
  }
  console.log('耗时', ((Date.now() - t0) / 1000).toFixed(1), '秒')
  process.exit(0)
}
console.error('超时')
process.exit(1)
