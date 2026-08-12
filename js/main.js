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
downloadBtn.onclick = () => alert('Download');
compBtn.onclick = () => alert('Compiling');
