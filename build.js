const fs = require('fs');
const html = fs.readFileSync('src/index.html', 'utf8');
const js = ['data.js', 'engine.js', 'help.js', 'show.js', 'audio.js', 'ui.js'].map(f => fs.readFileSync('src/' + f, 'utf8')).join('\n;\n');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html.replace('<!--SCRIPTS-->', () => '<script>\n' + js + '\n</script>'));
fs.copyFileSync('dist/index.html', 'index.html');
console.log('dist/index.html', fs.statSync('dist/index.html').size, 'bytes');
