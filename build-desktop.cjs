require('esbuild').buildSync({
 entryPoints: [require.resolve('express')],
 bundle: true, platform: 'node', format: 'cjs',
 outfile: 'client/electron/vendor-express.cjs',
});
