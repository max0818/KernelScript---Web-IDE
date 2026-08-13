const runBtn = document.getElementById('runBtn');
const downloadBtn = document.getElementById('downloadBtn');
const compBtn = document.getElementById('compBtn');

document.onkeydown = e => {
	if (e.key === 'F1') {
		e.preventDefault();

		runBtn.onclick();
	} else if (e.key === 'F2') {
		e.preventDefault();

		downloadBtn.onclick();
	} else if (e.key === 'F3') {
		e.preventDefault();

		compBtn.onclick();
	}
};

runBtn.onclick = () => new TokensAssembler(code.value);

downloadBtn.onclick = () => {
	if (code.length > 0) {
		const blob = new Blob([code.value], {type: 'text/plain;charset=utf-8'});
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = 'Code from KS Web IDE.ks';
		link.click();
		URL.revokeObjectURL(link.href);
	} else alert('Файл пуст');
};

compBtn.onclick = () => alert('Compiling');
