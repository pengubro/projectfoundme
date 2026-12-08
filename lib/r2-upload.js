// Uploads a file straight to R2 with real progress (0 to 1).
export async function uploadToR2(file, folder, onProgress) {
  const contentType = file.type || 'application/octet-stream'

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, contentType, size: file.size, folder }),
  })
  if (!res.ok) {
    const j = await res.json().catch(() => ({}))
    throw new Error(j.error || 'Could not start upload.')
  }
  const { uploadUrl, publicUrl } = await res.json()

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl)
    xhr.setRequestHeader('Content-Type', contentType)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new Error(`Storage rejected the upload (${xhr.status}).`))
    }
    xhr.onerror = () => reject(new Error('Upload blocked. Check the R2 CORS rules.'))
    xhr.ontimeout = () => reject(new Error('Upload timed out. Try again.'))
    xhr.send(file)
  })

  return publicUrl
}
