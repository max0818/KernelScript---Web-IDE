const lines = document.getElementById('lines');
const code = document.querySelector('.code');

let tempBr = 0;

code.oninput = () => {
	addLines();
	removeLines();
	autoSave();
};

code.onkeydown = e => {
	if (e.key === 'Tab') {
		e.preventDefault();

		const start = code.selectionStart;
		const end = code.selectionEnd;
		
		code.value = code.value.substring(0, start) + '\t' + code.value.substring(end);
		code.selectionEnd = start + 1;
		code.selectionStart = start + 1;
	} else if (
		e.key === '"' ||
		e.key === '\'' ||
		e.key === '`'
	) {
		e.preventDefault();

		const start = code.selectionStart;
		const end = code.selectionEnd;
		
		code.value = code.value.substring(0, start) + e.key + e.key + code.value.substring(end);
		code.selectionEnd = start + 1;
		code.selectionStart = start + 1;
	} else if (e.key === '(') {
		e.preventDefault();
		
		const start = code.selectionStart;
		const end = code.selectionEnd;

		code.value = code.value.substring(0, start) + '()' + code.value.substring(end);
		code.selectionEnd = start + 1;
		code.selectionStart = start + 1;
	} else if (e.key === '[') {
		e.preventDefault();
		
		const start = code.selectionStart;
		const end = code.selectionEnd;

		code.value = code.value.substring(0, start) + '[]' + code.value.substring(end);
		code.selectionEnd = start + 1;
		code.selectionStart = start + 1;
	} else if (e.key === '{') {
		e.preventDefault();
		
		const start = code.selectionStart;
		const end = code.selectionEnd;

		code.value = code.value.substring(0, start) + '{}' + code.value.substring(end);
		code.selectionEnd = start + 1;
		code.selectionStart = start + 1;
	}
};

if (localStorage.getItem('Temp KS Code')) {
	code.value = localStorage.getItem('Temp KS Code') || '';
	code.oninput();
}

code.selectionEnd = 0;

function autoSave() {
	localStorage.setItem('Temp KS Code', code.value);
}

function addLines() {
	let br = code.value.match(/\n/g) || [];

	for (let i = tempBr; i < br.length; i++) {
		lines.innerHTML += '<br>' + (i + 2);
	}

	tempBr = br.length;
}

function removeLines() {
	const br = lines.getElementsByTagName('br');

	for (let i = br.length; i > tempBr; i--) {
		const temp = lines.innerHTML.lastIndexOf('<br>');
		lines.innerHTML = lines.innerHTML.slice(0, temp);
	}

	tempBr = br.length;
}
