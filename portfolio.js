const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
const depthScenes = [...all('[data-scroll-depth]')]
let depthFramePending = false

function updateScrollDepth() {
  depthFramePending = false
  const viewport = document.documentElement.clientHeight
  const strength = motion.matches ? 1 : 0.62
  const positions = depthScenes.map(scene => {
    const bounds = scene.getBoundingClientRect()
    const center = bounds.top + bounds.height / 2
    return Math.max(-1, Math.min(1, (center - viewport * 0.48) / (viewport * 0.55)))
  })
  depthScenes.forEach((scene, index) => {
    const depth = positions[index] * strength
    const direction = index === 2 ? -1 : 1
    scene.style.setProperty('--scroll-turn', (depth * 24 * direction).toFixed(2) + 'deg')
    scene.style.setProperty('--scroll-tip', (depth * -17).toFixed(2) + 'deg')
    scene.style.setProperty('--scroll-shift', (depth * -52).toFixed(2) + 'px')
  })
}

function scheduleScrollDepth() {
  if (depthFramePending) return
  depthFramePending = true
  requestAnimationFrame(updateScrollDepth)
}

addEventListener('scroll', scheduleScrollDepth, { passive: true })
addEventListener('resize', scheduleScrollDepth)
motion.addEventListener('change', scheduleScrollDepth)
scheduleScrollDepth()

const finePointer = matchMedia('(hover: hover) and (pointer: fine)')

function addPointerDepth(surface, layer) {
  surface.addEventListener('pointermove', event => {
    if (!motion.matches || !finePointer.matches || event.pointerType !== 'mouse') return
    const bounds = surface.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    layer.style.setProperty('--tilt-x', (0.5 - y / bounds.height) * 8 + 'deg')
    layer.style.setProperty('--tilt-y', (x / bounds.width - 0.5) * 8 + 'deg')
    layer.style.setProperty('--x', x + 'px')
    layer.style.setProperty('--y', y + 'px')
  })
  surface.addEventListener('pointerleave', () => {
    for (const property of ['--tilt-x', '--tilt-y', '--x', '--y']) {
      layer.style.removeProperty(property)
    }
  })
}

addPointerDepth($('.portrait'), $('.orbit'))
all('#work .card, #events .card').forEach(card => addPointerDepth(card, card))

const postTrack = $('#featured-posts')
const postControls = $('.posts-controls')
const postButtons = [...all('[data-post-step]')]

function syncPostControls() {
  const end = postTrack.scrollWidth - postTrack.clientWidth
  postButtons[0].disabled = postTrack.scrollLeft <= 1
  postButtons[1].disabled = postTrack.scrollLeft >= end - 1
}

postButtons.forEach(button => {
  button.onclick = () => {
    const [firstPost, secondPost] = postTrack.children
    const step = secondPost.offsetLeft - firstPost.offsetLeft
    postTrack.scrollBy({
      left: Number(button.dataset.postStep) * step,
      behavior: motion.matches ? 'smooth' : 'instant'
    })
  }
})
postControls.hidden = false
postTrack.addEventListener('scroll', syncPostControls, {passive:true})
new ResizeObserver(syncPostControls).observe(postTrack)
syncPostControls()

const menu = $('#menu')
function toggle(open) {
  $('#links').classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.textContent = open ? '×' : '☰'
}
menu.onclick = () => toggle(!$('#links').classList.contains('open'))
all('nav a').forEach(link => link.onclick = () => toggle(false))
const dialog = $('dialog')
const photos = [...all('.photo')]
let current = 0
function show(index) {
  current = (index + 10) % 10
  const title = photos[Math.floor(current / 3)].querySelector('img').alt
  $('dialog img').src = 'media/' + current + '.webp'
  $('dialog img').alt = title
  $('dialog span').textContent = title + ' · ' + (current + 1) + ' / 10'
}
photos.forEach(button => button.onclick = () => {
  show(Number(button.dataset.index))
  dialog.showModal()
})
$('#previous').onclick = () => show(current - 1)
$('#next').onclick = () => show(current + 1)
$('#close').onclick = () => dialog.close()
dialog.onclick = event => { if (event.target === dialog) dialog.close() }
document.addEventListener('keydown', event => {
  if(event.key === 'Escape') toggle(false)
  if(!dialog.open) return
  if(event.key === 'ArrowRight') show(current + 1)
  if(event.key === 'ArrowLeft') show(current - 1)
})
let startX
dialog.ontouchstart = e => { startX = e.touches[0].clientX }
dialog.ontouchend = e => {
  const dx = e.changedTouches[0].clientX - startX
  if (Math.abs(dx) > 55) show(current + (dx < 0 ? 1 : -1))
}
if(motion.matches) {
  const observer = new IntersectionObserver(entries => {
    for(const {target, isIntersecting} of entries) {
      if(!isIntersecting) continue
      observer.unobserve(target)
      if(target.dataset.n) {
        const start = performance.now()
        function count(time) {
          const progress = Math.min(1,Math.max(0,(time-start)/950))
          target.textContent = Math.round(target.dataset.n * (1-(1-progress)**2))
          if(progress < 1) requestAnimationFrame(count)
        }
        requestAnimationFrame(count)
      } else target.classList.add('reveal')
    }
  })
  all('[data-n],article,.tags').forEach(el=>observer.observe(el))
  const line = $('.timeline')
  function progress() {
    const box = line.getBoundingClientRect()
    line.style.setProperty('--progress',Math.min(100,Math.max(0,100*(innerHeight*.76-box.top)/box.height))+'%')
  }
  progress()
  addEventListener('scroll', progress, {passive:true})
  addEventListener('resize', progress)
}
