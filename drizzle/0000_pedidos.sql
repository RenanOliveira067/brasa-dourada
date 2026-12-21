CREATE TABLE pedidos (
  numero INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente TEXT NOT NULL,
  chave TEXT NOT NULL,
  dados TEXT NOT NULL,
  criado TEXT NOT NULL,
  UNIQUE(cliente, chave)
);

