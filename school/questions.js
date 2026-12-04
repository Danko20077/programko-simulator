export default [
  {
    "title": "Pozdrav",
    "prompt": "Vypiš slovo Ahoj s velkým A.",
    "lines": [
      "printf(\"Ahoj\");"
    ],
    "cases": [
      [
        "",
        "Ahoj"
      ]
    ],
    "notes": [
      "Vypiš text přesně podle zadání."
    ],
    "gap": {
      "line": 0,
      "answer": "A"
    }
  },
  {
    "title": "Číslo učebny",
    "prompt": "Vypiš číslo 12 jako celé číslo.",
    "lines": [
      "int trida = 12;",
      "printf(\"%d\", trida);"
    ],
    "cases": [
      [
        "",
        "12"
      ]
    ],
    "notes": [
      "Ulož číslo učebny.",
      "Vypiš celé číslo."
    ],
    "gap": {
      "line": 0,
      "answer": "12"
    }
  },
  {
    "title": "Součet",
    "prompt": "Sečti čísla 3 a 4 a vypiš výsledek.",
    "lines": [
      "int soucet = 3 + 4;",
      "printf(\"%d\", soucet);"
    ],
    "cases": [
      [
        "",
        "7"
      ]
    ],
    "notes": [
      "Sečti obě hodnoty.",
      "Vypiš uložený součet."
    ],
    "gap": {
      "line": 0,
      "answer": "+"
    }
  },
  {
    "title": "Písmeno",
    "prompt": "Vypiš jedno velké písmeno C.",
    "lines": [
      "putchar('C');"
    ],
    "cases": [
      [
        "",
        "C"
      ]
    ],
    "notes": [
      "Funkce putchar vypíše jeden znak."
    ],
    "gap": {
      "line": 0,
      "answer": "C"
    }
  },
  {
    "title": "Dvě čísla",
    "prompt": "Vypiš čísla 2 a 5 oddělená jednou mezerou.",
    "lines": [
      "printf(\"%d %d\", 2, 5);"
    ],
    "cases": [
      [
        "",
        "2 5"
      ]
    ],
    "notes": [
      "Mezera ve formátu oddělí obě čísla."
    ],
    "gap": {
      "line": 0,
      "answer": "5"
    }
  },
  {
    "title": "Počet lavic",
    "prompt": "Ve třídě jsou tři řady po dvou lavicích. Vypiš počet lavic.",
    "lines": [
      "int lavice = 3 * 2;",
      "printf(\"%d\", lavice);"
    ],
    "cases": [
      [
        "",
        "6"
      ]
    ],
    "notes": [
      "Vynásob počet řad počtem lavic v řadě.",
      "Vypiš výsledek."
    ],
    "gap": {
      "line": 0,
      "answer": "*"
    }
  },
  {
    "title": "Vzkaz",
    "prompt": "Vypiš text Mam sesit přesně takto, bez diakritiky.",
    "lines": [
      "printf(\"Mam sesit\");"
    ],
    "cases": [
      [
        "",
        "Mam sesit"
      ]
    ],
    "notes": [
      "Text mezi uvozovkami se vypíše včetně mezery."
    ],
    "gap": {
      "line": 0,
      "answer": ")"
    }
  },
  {
    "title": "Další stránka",
    "prompt": "Načti celé číslo. Vypiš číslo o jedna větší.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", n + 1);"
    ],
    "cases": [
      [
        "4",
        "5"
      ],
      [
        "9",
        "10"
      ],
      [
        "0",
        "1"
      ]
    ],
    "notes": [
      "Připrav proměnnou pro celé číslo.",
      "Načti číslo ze vstupu.",
      "Přičti jedničku a vypiš výsledek."
    ],
    "gap": {
      "line": 2,
      "answer": "n + 1"
    }
  },
  {
    "title": "Dvojnásobek",
    "prompt": "Načti celé číslo a vypiš jeho dvojnásobek.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", 2 * n);"
    ],
    "cases": [
      [
        "3",
        "6"
      ],
      [
        "0",
        "0"
      ],
      [
        "-2",
        "-4"
      ]
    ],
    "notes": [
      "Připrav proměnnou pro celé číslo.",
      "Načti číslo ze vstupu.",
      "Vynásob číslo dvěma."
    ],
    "gap": {
      "line": 2,
      "answer": "2 * n"
    }
  },
  {
    "title": "O dvě méně",
    "prompt": "Načti celé číslo a odečti od něj dvě. Vypiš výsledek.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", n - 2);"
    ],
    "cases": [
      [
        "8",
        "6"
      ],
      [
        "2",
        "0"
      ],
      [
        "0",
        "-2"
      ]
    ],
    "notes": [
      "Připrav proměnnou pro celé číslo.",
      "Načti číslo ze vstupu.",
      "Odečti dvě a vypiš výsledek."
    ],
    "gap": {
      "line": 2,
      "answer": "n - 2"
    }
  },
  {
    "title": "Dvojice",
    "prompt": "Načti počet žáků. Vypiš, kolik celých dvojic mohou vytvořit.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", n / 2);"
    ],
    "cases": [
      [
        "7",
        "3"
      ],
      [
        "8",
        "4"
      ],
      [
        "1",
        "0"
      ]
    ],
    "notes": [
      "Připrav proměnnou pro celé číslo.",
      "Načti číslo ze vstupu.",
      "Celočíselné dělení počítá úplné dvojice."
    ],
    "gap": {
      "line": 2,
      "answer": "n / 2"
    }
  },
  {
    "title": "Poslední číslice",
    "prompt": "Načti nezáporné celé číslo a vypiš jeho poslední číslici.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", n % 10);"
    ],
    "cases": [
      [
        "38",
        "8"
      ],
      [
        "10",
        "0"
      ],
      [
        "7",
        "7"
      ]
    ],
    "notes": [
      "Připrav proměnnou pro celé číslo.",
      "Načti číslo ze vstupu.",
      "Zbytek po dělení deseti je poslední číslice."
    ],
    "gap": {
      "line": 2,
      "answer": "n % 10"
    }
  },
  {
    "title": "Tři řady",
    "prompt": "Načti počet židlí v jedné řadě. Vypiš počet židlí ve třech stejných řadách.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", n * 3);"
    ],
    "cases": [
      [
        "3",
        "9"
      ],
      [
        "5",
        "15"
      ],
      [
        "0",
        "0"
      ]
    ],
    "notes": [
      "Připrav proměnnou pro celé číslo.",
      "Načti číslo ze vstupu.",
      "Vynásob počet židlí třemi."
    ],
    "gap": {
      "line": 2,
      "answer": "n * 3"
    }
  },
  {
    "title": "Ozvěna",
    "prompt": "Načti jeden znak a vypiš ho dvakrát za sebou.",
    "lines": [
      "int znak = getchar();",
      "putchar(znak);",
      "putchar(znak);"
    ],
    "cases": [
      [
        "K",
        "KK"
      ],
      [
        "a",
        "aa"
      ],
      [
        "7",
        "77"
      ]
    ],
    "notes": [
      "Přečti jeden znak.",
      "Vypiš znak poprvé.",
      "Vypiš stejný znak podruhé."
    ],
    "gap": {
      "line": 0,
      "answer": "getchar()"
    }
  },
  {
    "title": "Dva košíky",
    "prompt": "Načti dvě celá čísla. Vypiš jejich součet.",
    "lines": [
      "int a, b;",
      "scanf(\"%d%d\", &a, &b);",
      "printf(\"%d\", a + b);"
    ],
    "cases": [
      [
        "3 8",
        "11"
      ],
      [
        "2 0",
        "2"
      ],
      [
        "-2 2",
        "0"
      ]
    ],
    "notes": [
      "Připrav dvě celočíselné proměnné.",
      "Načti obě čísla ve stejném pořadí.",
      "Sečti obě čísla a vypiš součet."
    ],
    "gap": {
      "line": 2,
      "answer": "printf(\"%d\", a + b);"
    }
  },
  {
    "title": "Zbývá kříd",
    "prompt": "Načti počet kříd a počet spotřebovaných kříd. Vypiš, kolik jich zbývá.",
    "lines": [
      "int a, b;",
      "scanf(\"%d%d\", &a, &b);",
      "printf(\"%d\", a - b);"
    ],
    "cases": [
      [
        "9 4",
        "5"
      ],
      [
        "6 6",
        "0"
      ],
      [
        "1 0",
        "1"
      ]
    ],
    "notes": [
      "Připrav dvě celočíselné proměnné.",
      "Načti obě čísla ve stejném pořadí.",
      "Od původního počtu odečti spotřebované křídy."
    ],
    "gap": {
      "line": 2,
      "answer": "printf(\"%d\", a - b);"
    }
  },
  {
    "title": "Obsah obdélníku",
    "prompt": "Načti šířku a výšku obdélníku jako dvě celá čísla. Vypiš jeho obsah.",
    "lines": [
      "int a, b;",
      "scanf(\"%d%d\", &a, &b);",
      "printf(\"%d\", a * b);"
    ],
    "cases": [
      [
        "3 4",
        "12"
      ],
      [
        "2 2",
        "4"
      ],
      [
        "7 1",
        "7"
      ]
    ],
    "notes": [
      "Připrav dvě celočíselné proměnné.",
      "Načti obě čísla ve stejném pořadí.",
      "Obsah je šířka krát výška."
    ],
    "gap": {
      "line": 2,
      "answer": "printf(\"%d\", a * b);"
    }
  },
  {
    "title": "Obvod obdélníku",
    "prompt": "Načti dvě celé délky stran obdélníku. Vypiš jeho obvod.",
    "lines": [
      "int a, b;",
      "scanf(\"%d%d\", &a, &b);",
      "printf(\"%d\", 2 * (a + b));"
    ],
    "cases": [
      [
        "3 4",
        "14"
      ],
      [
        "2 2",
        "8"
      ],
      [
        "5 1",
        "12"
      ]
    ],
    "notes": [
      "Připrav dvě celočíselné proměnné.",
      "Načti obě čísla ve stejném pořadí.",
      "Sečti obě délky a součet vynásob dvěma."
    ],
    "gap": {
      "line": 2,
      "answer": "printf(\"%d\", 2 * (a + b));"
    }
  },
  {
    "title": "Sudé číslo",
    "prompt": "Načti nezáporné celé číslo. Pro sudé vypiš 1, pro liché 0.",
    "lines": [
      "int n;",
      "scanf(\"%d\", &n);",
      "printf(\"%d\", n % 2 == 0);"
    ],
    "cases": [
      [
        "4",
        "1"
      ],
      [
        "3",
        "0"
      ],
      [
        "0",
        "1"
      ]
    ],
    "notes": [
      "Připrav celé číslo.",
      "Načti vstup.",
      "Sudé číslo má po dělení dvěma nulový zbytek."
    ],
    "gap": {
      "line": 2,
      "answer": "printf(\"%d\", n % 2 == 0);"
    }
  },
  {
    "title": "Větší číslo",
    "prompt": "Načti dvě celá čísla. Vypiš větší z nich. Při shodě vypiš společnou hodnotu.",
    "lines": [
      "int a, b;",
      "scanf(\"%d%d\", &a, &b);",
      "if (b > a) a = b;",
      "printf(\"%d\", a);"
    ],
    "cases": [
      [
        "4 2",
        "4"
      ],
      [
        "1 5",
        "5"
      ],
      [
        "3 3",
        "3"
      ]
    ],
    "notes": [
      "Připrav dvě čísla.",
      "Načti obě hodnoty.",
      "Když je druhá větší, ulož ji do první.",
      "Vypiš větší hodnotu."
    ],
    "gap": {
      "line": 2,
      "answer": "if (b > a) a = b;"
    }
  },
  {
    "title": "Obrácené pořadí",
    "prompt": "Načti dvě celá čísla. Vypiš je v opačném pořadí, oddělená mezerou.",
    "lines": [
      "int a, b;",
      "scanf(\"%d%d\", &a, &b);",
      "printf(\"%d %d\", b, a);"
    ],
    "cases": [
      [
        "1 9",
        "9 1"
      ],
      [
        "0 3",
        "3 0"
      ],
      [
        "7 7",
        "7 7"
      ]
    ],
    "notes": [
      "Připrav dvě proměnné.",
      "Načti čísla v zadaném pořadí.",
      "Vypiš nejprve druhé číslo, pak první."
    ],
    "gap": {
      "line": 2,
      "answer": "printf(\"%d %d\", b, a);"
    }
  }
]
