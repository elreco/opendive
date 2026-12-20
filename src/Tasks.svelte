<script lang="ts">
  import { Plus, Check, X, Timer, ListChecks, CornerUpLeft, Pencil } from '@lucide/svelte';
  import { taskLimit, type Translate, type Task } from './model';
  let {
    t,
    tasks = $bindable(),
    celebrate,
    start,
    active,
  }: {
    t: Translate;
    tasks: Task[];
    celebrate: () => void;
    start: (name: string) => void;
    active: boolean;
  } = $props();
  let draft = $state('');
  let undo = $state<{ index: number; task: Task }>();
  let editing = $state<number>();
  let field: HTMLInputElement;
  const n = $derived(tasks.filter((task) => task.done).length);
  function add(event: SubmitEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    if (editing !== undefined) {
      const task = tasks.find((item) => item.id === editing);
      if (task) task.text = draft.trim();
    } else if (tasks.length < taskLimit) {
      tasks.unshift({ id: Date.now(), text: draft.trim(), done: false });
    } else return;
    editing = undefined;
    draft = '';
    field.focus();
  }
  function toggle(task: Task) {
    const row = tasks.find((item) => item.id === task.id);
    if (!row) return;
    row.done = !row.done;
    if (row.done) celebrate();
  }
</script>

<div class="tasks inner">
  <div class="summary">
    <div>
      <h2>{n === tasks.length && n ? t('Bien joué !', 'All done!') : t('Mes tâches', 'My tasks')}</h2>
      <p>
        {tasks.length
          ? t('Sur cet appareil', 'On this device')
          : t('Une chose à la fois.', 'One thing at a time.')}
      </p>
    </div>
    <div class="counter">{n} / {tasks.length}</div>
  </div>
  <div class="rail">
    <span style:width={tasks.length ? (n / tasks.length) * 100 + '%' : '0%'}></span>
  </div>
  <form class="composer taskform" onsubmit={add}>
    <input
      bind:this={field}
      bind:value={draft}
      type="text"
      maxlength="180"
      autocomplete="off"
      placeholder={editing
        ? t('Modifier la tâche', 'Edit task')
        : t('Ajouter une tâche…', 'Add a task…')}
      aria-label={t('Tâche', 'Task')}
    />
    {#if editing}<button
        type="button"
        class="icon"
        title={t('Annuler', 'Cancel')}
        onclick={() => {
          editing = undefined;
          draft = '';
        }}
      >
        <X size={17} />
      </button>{/if}
    <button
      class="round"
      disabled={!draft.trim() || (!editing && tasks.length >= taskLimit)}
      title={editing ? t('Enregistrer', 'Save') : t('Ajouter', 'Add')}
    >
      {#if editing}<Check size={18} />{:else}<Plus size={19} />{/if}
    </button>
  </form>
  {#if tasks.length >= taskLimit}<p>
      {t('Limite de 60 tâches atteinte.', '60 task limit reached.')}
    </p>{/if}
  {#if undo && tasks.length < taskLimit}
    <button
      class="link undo"
      onclick={() => {
        if (undo) tasks.splice(undo.index, 0, undo.task);
        undo = undefined;
      }}
    >
      <CornerUpLeft size={14} />{t('Annuler la suppression', 'Undo deletion')}
    </button>
  {/if}
  <div class="items scroll">
    {#each tasks as task, index (task.id)}
      <div class={['task', { checked: task.done }]}>
        <button class="tick" aria-pressed={task.done} onclick={() => toggle(task)}>
          <i>
            {#if task.done}<Check size={15} strokeWidth={3} />{/if}
          </i><span>{task.text}</span>
        </button>
        {#if !task.done && !active}<button
            class="icon"
            title={t('Lancer un focus', 'Start focus')}
            onclick={() => start(task.text)}
          >
            <Timer size={17} />
          </button>{/if}
        <button
          class="icon"
          title={t('Modifier', 'Edit')}
          onclick={() => {
            editing = task.id;
            draft = task.text;
            field.focus();
          }}
        >
          <Pencil size={14} />
        </button>
        <button
          class="icon"
          title={t('Supprimer', 'Delete')}
          onclick={() => {
            if (editing === task.id) {
              editing = undefined;
              draft = '';
            }
            undo = { index, task };
            tasks.splice(index, 1);
          }}
        >
          <X size={16} />
        </button>
      </div>
    {:else}
      <div class="empty">
        <ListChecks size={37} />
        <p>
          {t(
            'Une idée en tête ? Note-la ici, puis lance un focus avec le petit minuteur.',
            'Something on your mind? Add it here and use the timer to start focusing.',
          )}
        </p>
      </div>
    {/each}
  </div>
</div>
