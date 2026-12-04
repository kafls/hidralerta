# Hidralerta

Plataforma web de alertas meteorológicos críticos (chuva intensa, enchente, tempestade e deslizamento) com acessibilidade universal. A interface e os estímulos do alerta mudam conforme o perfil: voz e sirene (visual), luz e vibração (auditivo) ou aviso padrão. Projeto escolar, com alertas simulados.

## Estrutura
```
index.html        página principal
css/style.css     estilos
js/config.js      URL e chave do Supabase
js/db.js          comunicação com o banco
js/app.js         lógica do site (perfis, alertas, voz, luz, vibração)
database/schema.sql   tabelas e regras do Supabase
```

## Configurar o Supabase
1. Crie um projeto em supabase.com.
2. Abra **SQL Editor**, cole o conteúdo de `database/schema.sql` e clique em **Run**.
3. Em **Project Settings > API**, copie a **Project URL** e a chave **anon / publishable**.
4. Cole os dois valores em `js/config.js`.
5. Envie para o GitHub (`git add .`, `git commit`, `git push`). A Vercel publica sozinha.

Sem o passo 4, o site funciona normalmente em modo local, sem banco.

## Como funciona o banco
- `alertas`: cada alerta emitido. Aparelhos com o site aberto recebem o alerta em tempo real.
- `dicas`: textos das dicas de segurança.
- A chave anon é pública. A proteção vem das regras RLS do `schema.sql`.
