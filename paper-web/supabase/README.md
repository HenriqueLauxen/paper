# Workflows no Supabase

Execute `supabase/migrations/20260607164500_workflows.sql` no projeto Supabase.

Ela cria:

- tabela `public.workflows`
- tabela `public.workflow_files`
- bucket privado `workflow-files`
- RLS para bloquear IDOR por `owner_id = auth.uid()`
- policies de Storage baseadas no path `<workflow_id>/<file_id>/<nome>`

Regras de seguranca:

- o browser usa somente `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- nenhuma service role deve ser exposta no frontend
- o JWT Supabase do usuario precisa estar presente na sessao do navegador
- SQL Injection e IDOR ficam bloqueados por PostgREST e RLS
- XSS e payloads maliciosos sao reduzidos por React escaping, limites de campos e ausencia de `dangerouslySetInnerHTML`
- uploads sao privados, limitados a 50 MB e mime types declarados na migration
