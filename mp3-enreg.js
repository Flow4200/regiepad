// Sonopad : convertit en MP3 pendant l'enregistrement, à part de l'application (rien ne la ralentit).
// Encodeur : lame.min.js (LGPL-3.0, voir lame.LICENSE.txt).
try { importScripts('./lame.min.js'); } catch (e) { postMessage({ erreur: String(e) }); }
const seize = c => { const s = new Int16Array(c.length); for (let i = 0; i < c.length; i++) { const v = Math.max(-1, Math.min(1, c[i])); s[i] = v < 0 ? v * 32768 : v * 32767; } return s; };
onmessage = e => {
    const { frequence, port } = e.data;
    const enc = new lamejs.Mp3Encoder(2, frequence, 192);
    let morceaux = [];
    port.onmessage = m => {
        if (m.data === 'fin') { const f = enc.flush(); if (f.length) morceaux.push(f); postMessage({ blob: new Blob(morceaux, { type: 'audio/mpeg' }) }); morceaux = []; return; }
        const d = enc.encodeBuffer(seize(m.data[0]), seize(m.data[1]));
        if (d.length) morceaux.push(d);
    };
};
if (self.lamejs) postMessage({ pret: true });
