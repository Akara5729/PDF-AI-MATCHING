<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import Icon from "../lib/Icon.svelte";

  export let results: {
    score: number;
    total: number;
    correct: number;
    results: Array<{
      field: string;
      expected: string;
      answer: string;
      correct: boolean;
    }>;
    checkboxResults?: Array<{
      name: string;
      label: string;
      expected: boolean;
      actual: boolean;
      correct: boolean;
    }>;
    textFieldScore?: { correct: number; total: number };
    checkboxScore?: { correct: number; total: number };
  };

  const dispatch = createEventDispatcher();

  function handleRestart() {
    dispatch("restart");
  }

  function getScoreColor(score: number) {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  }

  function getScoreBgColor(score: number) {
    if (score >= 80) return "bg-green-50 border-green-200";
    if (score >= 60) return "bg-yellow-50 border-yellow-200";
    return "bg-red-50 border-red-200";
  }

  function getScoreMessage(score: number) {
    if (score === 100) return "Perfect Score! Outstanding!";
    if (score >= 80) return "Great Job! Well Done!";
    if (score >= 60) return "Good Effort! Keep Practicing!";
    return "Keep Trying! You Can Do Better!";
  }
</script>

<div class="max-w-4xl mx-auto">
  <h2 class="text-3xl font-bold text-gray-900 mb-6 flex items-center">
    <Icon name="chartBar" className="w-8 h-8 mr-3 text-indigo-600" />
    Your Results
  </h2>

  <!-- Score Card -->
  <div
    class="mb-8 {getScoreBgColor(
      results.score,
    )} border-2 rounded-2xl p-8 text-center"
  >
    <div class="mb-4">
      <div class="text-6xl font-bold {getScoreColor(results.score)} mb-2">
        {results.score}%
      </div>
      <div class="text-2xl font-semibold text-gray-700">
        {getScoreMessage(results.score)}
      </div>
    </div>
    <div class="flex items-center justify-center space-x-8 text-gray-600">
      <div>
        <Icon name="check" className="w-6 h-6 inline mr-1 text-green-600" />
        <span class="font-semibold">{results.correct}</span> Correct
      </div>
      <div>
        <Icon name="xmark" className="w-6 h-6 inline mr-1 text-red-600" />
        <span class="font-semibold">{results.total - results.correct}</span> Incorrect
      </div>
      <div>
        <span class="font-semibold">{results.total}</span> Total
      </div>
    </div>

    <!-- Sub-scores breakdown -->
    {#if results.textFieldScore && results.checkboxScore}
      <div
        class="mt-4 pt-4 border-t border-gray-300 flex justify-center space-x-8 text-sm"
      >
        <div class="bg-white px-4 py-2 rounded-lg">
          <span class="text-gray-600">Text Fields:</span>
          <span class="font-semibold text-indigo-600"
            >{results.textFieldScore.correct}/{results.textFieldScore
              .total}</span
          >
        </div>
        <div class="bg-white px-4 py-2 rounded-lg">
          <span class="text-gray-600">Checkboxes:</span>
          <span class="font-semibold text-indigo-600"
            >{results.checkboxScore.correct}/{results.checkboxScore.total}</span
          >
        </div>
      </div>
    {/if}
  </div>

  <!-- Text Field Results -->
  <div class="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6">
    <div class="bg-gray-50 px-6 py-4 border-b border-gray-200">
      <h3 class="text-lg font-semibold text-gray-900">Text Field Results</h3>
    </div>
    <div class="divide-y divide-gray-200">
      {#each results.results as result}
        <div class="px-6 py-4 {result.correct ? 'bg-green-50' : 'bg-red-50'}">
          <div class="flex items-start justify-between mb-2">
            <div class="flex items-center">
              {#if result.correct}
                <div
                  class="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center mr-3"
                >
                  <Icon name="check" className="w-4 h-4 text-white" />
                </div>
              {:else}
                <div
                  class="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center mr-3"
                >
                  <Icon name="xmark" className="w-4 h-4 text-white" />
                </div>
              {/if}
              <h4 class="font-semibold text-gray-900">{result.field}</h4>
            </div>
          </div>
          <div class="ml-9 space-y-1">
            <div class="text-sm">
              <span class="text-gray-600">Your Answer:</span>
              <span
                class="font-medium {result.correct
                  ? 'text-green-700'
                  : 'text-red-700'}"
              >
                {result.answer || "(empty)"}
              </span>
            </div>
            {#if !result.correct}
              <div class="text-sm">
                <span class="text-gray-600">Expected:</span>
                <span class="font-medium text-green-700">{result.expected}</span
                >
              </div>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Checkbox Results -->
  {#if results.checkboxResults && results.checkboxResults.length > 0}
    <div
      class="bg-white border border-gray-200 rounded-xl overflow-hidden mb-6"
    >
      <div class="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <h3 class="text-lg font-semibold text-gray-900">Checkbox Results</h3>
      </div>
      <div class="divide-y divide-gray-200">
        {#each results.checkboxResults as checkbox}
          <div
            class="px-6 py-3 {checkbox.correct ? 'bg-green-50' : 'bg-red-50'}"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center">
                {#if checkbox.correct}
                  <div
                    class="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center mr-3"
                  >
                    <Icon name="check" className="w-4 h-4 text-white" />
                  </div>
                {:else}
                  <div
                    class="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center mr-3"
                  >
                    <Icon name="xmark" className="w-4 h-4 text-white" />
                  </div>
                {/if}
                <h4 class="font-semibold text-gray-900">{checkbox.label}</h4>
              </div>
              <div class="flex items-center space-x-4 text-sm">
                <div>
                  <span class="text-gray-600">Expected:</span>
                  <span
                    class="font-medium {checkbox.expected
                      ? 'text-green-700'
                      : 'text-gray-500'}"
                  >
                    {checkbox.expected ? "☑ Checked" : "☐ Unchecked"}
                  </span>
                </div>
                <div>
                  <span class="text-gray-600">Your Answer:</span>
                  <span
                    class="font-medium {checkbox.correct
                      ? checkbox.actual
                        ? 'text-green-700'
                        : 'text-gray-500'
                      : 'text-red-700'}"
                  >
                    {checkbox.actual ? "☑ Checked" : "☐ Unchecked"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Actions -->
  <div class="mt-8 flex justify-center">
    <button
      type="button"
      on:click={handleRestart}
      class="px-8 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center"
    >
      <Icon name="arrowPath" className="w-5 h-5 mr-2" />
      Try Another PDF
    </button>
  </div>
</div>
