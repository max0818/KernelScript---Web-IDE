# KernelScript

A programming language with strong typing, modular architecture, and its own web‑based development environment.

---

## Features

- Flag system: enable only the modules you need in your program
- Strong typing: `bool`, `int`, `float`, `string`, `array`, `object`, `function`
- Arrays and objects
- Type checking always active  
- Conditional statements: `if-elif-else`, `match-case`
- Functions with types, default values, and rest parameters
- `while` loop
- Classes and inheritance  
- Built‑in `Web IDE` with a debug console
- Hotkeys: `F1–F4`
- Load and save `.ks` files

---

## Code Examples

### Standard Program

```
flag Console      # Adds print, input, clear
flag Math         # Adds math methods and constants
flag Typing       # Makes type declarations mandatory

fun circleArea(r: float) -> float {
    return Math.PI * r ** 2
}

var radius: float = 5.0
var area: float = circleArea(radius)

print("Circle area: " + area)

/*

Console output:

78.53981633974483

*/
```

### One‑Liner Program

```
flag Console; while (true) { print('Your value: ' + input('Enter a value: ')) }
```

---

## How to Run via the `KernelScript Web IDE`

1. Download or clone the full repository.
2. Open `index.html` in your browser.
3. Write your code in `KS`.
4. Press `F1` or click the `Run` button.
5. The output will appear in the console.

---

## Flags

Flags are placed at the top of the file.

### List of Flags

| Flag | Description |
|-|-|
| `Typing` | Enforce explicit type declarations |
| `Console` | `print`, `input`, `clear` |
| `Math` | Mathematical functions and constants |
| `String` | String methods |
| `Array` | Array methods |
| `Object` | Object methods |
| `JSON` | `stringify`, `parse` |
| `Navigator` | Date, system, devices |
| `CPU` | Processor operations |
| `RAM` | Memory operations |

---

## Type System

- `int -> float` — allowed (safe widening)
- `float -> int` — forbidden (data loss)
- Type checking always active
- `Typing` flag requires explicit type declarations

---

## Hotkeys

| Key | Action |
|-|-|
| `F1` | Run code |
| `F2` | Download `.ks` file |
| `F3` | Open `.ks` file |
| `F4` | Compile (in development) |

---

## License

### Project created by:

- Author, Lead Developer & Owner — max0818
- Programmer & Documentation Author — DeepSeek

#### 2026.
