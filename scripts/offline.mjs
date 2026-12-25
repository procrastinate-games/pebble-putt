import { readFileSync as read, writeFileSync } from 'node:fs'
const html = read('dist/index.html', 'utf8')
  .replace(
    /<script [^>]+src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read('dist/' + path, 'utf8').replaceAll('</script', '<\\/script') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, path) => '<style>' + read('dist/' + path, 'utf8') + '</style>',
  )
const license = [
  'node_modules/three/LICENSE',
  'node_modules/@fontsource-variable/nunito/LICENSE',
  'licenses/Game-Creator.txt',
]
  .map((path) => read(path, 'utf8'))
  .join('\n')
writeFileSync('dist/pebble-putt.html', html + '\n<!--' + license.replaceAll('--', '—') + '-->')
writeFileSync('dist/NOTICES.txt', license)
