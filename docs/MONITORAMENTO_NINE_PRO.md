# Monitoramento no Nine Pro

A referência funcional é o repositório fit360-copilot-health-13. O monitoramento é apresentado em /9fit/recovery e acessível pelo Hub. A navegação continua no Nine Pro.

## Contratos

A leitura usa fn_get_hub_snapshot() com a sessão Supabase e sem identidade fornecida pelo cliente. A função resolve o atleta e aplica as permissões existentes. Os valores e estados são apresentados conforme o contrato. A consulta não grava dados.

O contrato foi conferido na versão disponível no Lovable. O main deste repositório GitHub é anterior a essa versão e não contém a migração da função. Antes de integrar, alinhe as versões do aplicativo e confirme a disponibilidade da função no ambiente de destino. Se ela estiver indisponível, a tela informa erro e permite tentar novamente.

## Fluxos

Treino, dieta, hidratação e evolução continuam nos módulos existentes. A tela exibe os sinais disponíveis, os indicadores do Hub e o resumo semanal. A revisão de segurança encaminha ao ajuste de treino existente. Dados ausentes permanecem sem valor. A data e a fonte aparecem quando fornecidas pelo contrato.

A conexão direta com Apple Health e Google Fit exige integração nativa, permissões e validação de sincronização. Este trabalho não habilita essa conexão nem altera banco, políticas de acesso ou dados pessoais.

## Verificação

Execute node --experimental-strip-types --test tests/monitoramento.test.mjs para os testes de normalização. Execute o build e o typecheck do projeto conforme as instruções existentes. Valide os fluxos autenticados com uma conta de teste autorizada antes de publicar.
