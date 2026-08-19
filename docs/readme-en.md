# KernelScript

A programming language with strong typing, modular architecture, and its own web-based development environment.

---

## Features

- Strong typing: int, float, string, bool, array, object
- Type checking always enabled
- Flag system: enable only needed modules
- Built-in Web IDE with debug console
- Classes and inheritance
- Functions with types, default values, and rest parameters
- Conditionals: if-elif-else, switch-case-default
- Loops: while
- Arrays and objects
- Hotkeys: F1–F4
- Load and save .ks files

---

## Code Example

```
flag Console
flag Math
flag Typing

fun circleArea(r: float) -> float {
    return Math.PI * r ** 2
}

var radius: float = 5.0
var area: float = circleArea(radius)

print("Circle area: " + area)
```

---

## How to Run

1. Download or clone the repository.
2. Open index.html in your browser.
3. Write KS code in the editor.
4. Press F1 or click the Run button.
5. The result will appear in the console.

---

## Flags

| Flag       | Description                        |
|------------|------------------------------------|
| Typing     | Require explicit type declaration  |
| Console    | print, input, clear                |
| Math       | Mathematical functions             |
| String     | String methods                     |
| Array      | Array methods                      |
| Object     | Object methods                     |
| JSON       | stringify, parse                   |
| Navigator  | Date, system, devices              |
| CPU        | CPU operations                     |
| RAM        | Memory operations                  |

---

## Type System

- int -> float   allowed (safe widening)
- float -> int   forbidden (data loss)
- Type checking always active
- Typing flag requires explicit type declaration

---

## Hotkeys

| Key   | Action                        |
|-------|-------------------------------|
| F1    | Run code                      |
| F2    | Download .ks file             |
| F3    | Open .ks file                 |
| F4    | Compile (in development)      |

---

## License

Project created by max0818 x DeepSeek, 2026.
