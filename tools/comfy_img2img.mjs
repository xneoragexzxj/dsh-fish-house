// 图生图（ComfyUI API）：参考立绘 → SDXL + LoRA img2img
// 用法：node tools/comfy_img2img.mjs <参考图> "<prompt>" [seed] [denoise] [lora强度] [tag] [steps] [cfg]
import fs from 'node:fs'
import path from 'node:path'

const API = 'http://127.0.0.1:8188'
const OUT = 'D:/dsh-work/dsh-fish-house/scratch/img2img'
fs.mkdirSync(OUT, { recursive: true })

const refPath = process.argv[2]
const prompt = process.argv[3] || ''
const seed = Number(process.argv[4] || 1)
const denoise = Number(process.argv[5] || 0.55)
const strength = Number(process.argv[6] || 0.9)
const tag = process.argv[7] || 'x'
const steps = Number(process.argv[8] || 28)
const cfg = Number(process.argv[9] || 6)
const lora = process.argv[10] || 'pixel-V2-xl1024-v5a-0__p1x3l.safetensors'

if (!refPath || !fs.existsSync(refPath)) {
  console.error('参考图不存在:', refPath)
  process.exit(1)
}

// 1) 上传参考图到 ComfyUI 的 input 目录
const form = new FormData()
form.append('image', new Blob([fs.readFileSync(refPath)], { type: 'image/png' }), path.basename(refPath))
form.append('overwrite', 'true')
const up = await (await fetch(`${API}/upload/image`, { method: 'POST', body: form })).json()
if (!up.name) {
  console.error('上传失败:', JSON.stringify(up).slice(0, 300))
  process.exit(1)
}
console.log('参考图已上传:', up.name)

// 2) 构造 img2img 工作流
const workflow = {
  '1': { class_type: 'LoadImage', inputs: { image: up.name } },
  '4': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'sd_xl_base_1.0.safetensors' } },
  '10': {
    class_type: 'LoraLoader',
    inputs: { lora_name: lora, strength_model: strength, strength_clip: strength, model: ['4', 0], clip: ['4', 1] }
  },
  '2': { class_type: 'VAEEncode', inputs: { pixels: ['1', 0], vae: ['4', 2] } },
  '6': { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['10', 1] } },
  '7': {
    class_type: 'CLIPTextEncode',
    inputs: {
      text: 'text, watermark, blurry, deformed, bad anatomy, extra limbs, multiple characters, background scenery, photo, 3d render, nsfw, frame, border',
      clip: ['10', 1]
    }
  },
  '3': {
    class_type: 'KSampler',
    inputs: {
      seed,
      steps,
      cfg,
      sampler_name: 'dpmpp_2m',
      scheduler: 'karras',
      denoise,
      model: ['10', 0],
      positive: ['6', 0],
      negative: ['7', 0],
      latent_image: ['2', 0]
    }
  },
  '8': { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['4', 2] } },
  '9': { class_type: 'SaveImage', inputs: { filename_prefix: `dsh-i2i-${tag}`, images: ['8', 0] } }
}

// 3) 提交
const res = await fetch(`${API}/prompt`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt: workflow, client_id: 'dsh-i2i' })
})
const body = await res.json()
if (!body.prompt_id) {
  console.error('提交失败:', JSON.stringify(body).slice(0, 600))
  process.exit(1)
}
const id = body.prompt_id
console.log('已提交, prompt_id =', id)

// 4) 轮询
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
