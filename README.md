# Backend

   Este projeto utiliza [Node.js](https://nodejs.org/) com suporte a [Prisma ORM](https://www.prisma.io/) para acesso ao banco de dados.

## 1. Instalar dependências

```bash
npm install
```

2. Configuração do banco de dados
   Certifique-se de configurar a conexão com o banco no arquivo .env.

```bash
npx prisma generate --schema=./src/infra/prisma/schema.prisma
```

  Criar/Migrar estrutura do banco

```bash
npm run db:generate   # Gera os arquivos de migração
npm run db:push       # Aplica as mudanças no banco
```

3. Executar em desenvolvimento
   Para iniciar o servidor em modo de desenvolvimento (com reload automático):

```bash
npm run dev
```

4. Build para produção
   Gerar os arquivos otimizados de produção:
   
```bash  
npm run build
```

  Iniciar a aplicação em produção:
```bash  
npm start
```
