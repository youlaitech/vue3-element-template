<template>
  <div class="field-config-step">
    <!-- 统计与批量操作 -->
    <div class="stats-bar">
      <span>
        共
        <b>{{ fieldConfigs.length }}</b>
        个字段
      </span>
      <span>
        查询
        <b>{{ queryCount }}</b>
      </span>
      <span>
        列表
        <b>{{ listCount }}</b>
      </span>
      <span>
        表单
        <b>{{ formCount }}</b>
      </span>

      <!-- 批量操作 -->
      <div class="bulk-actions">
        <span class="field-config__bulk-label">批量:</span>
        <el-dropdown @command="(cmd: any) => bulkSet(cmd.key, cmd.value)">
          <el-button size="small" type="primary" plain>
            <el-icon><Search /></el-icon>
            查询
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="{ key: 'isShowInQuery', value: 1 }">
                全选
              </el-dropdown-item>
              <el-dropdown-item :command="{ key: 'isShowInQuery', value: 0 }">
                全不选
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-dropdown @command="(cmd: any) => bulkSet(cmd.key, cmd.value)">
          <el-button size="small" type="success" plain>
            <el-icon><List /></el-icon>
            列表
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="{ key: 'isShowInList', value: 1 }">全选</el-dropdown-item>
              <el-dropdown-item :command="{ key: 'isShowInList', value: 0 }">
                全不选
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-dropdown @command="(cmd: any) => bulkSet(cmd.key, cmd.value)">
          <el-button size="small" type="warning" plain>
            <el-icon><EditPen /></el-icon>
            表单
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item :command="{ key: 'isShowInForm', value: 1 }">全选</el-dropdown-item>
              <el-dropdown-item :command="{ key: 'isShowInForm', value: 0 }">
                全不选
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <!-- 字段卡片：取代原来的宽表，设置项在卡片内分行排布 -->
    <div v-loading="loading" :element-loading-text="loadingText" class="field-cards-wrap">
      <div ref="listRef" class="field-cards">
        <div v-for="row in fieldConfigs" :key="row.columnName" class="field-card">
          <el-icon class="sortable-handle field-config__drag">
            <Rank />
          </el-icon>
          <span class="field-column" :title="row.columnName">{{ row.columnName }}</span>
          <span class="field-meta" :title="`${row.columnType} → ${row.fieldType}`">
            {{ row.columnType }} → {{ row.fieldType }}
            <span v-if="row.maxLength">({{ row.maxLength }})</span>
          </span>

          <div class="field-naming">
            <span class="field-label">字段名</span>
            <el-input v-model="row.fieldName" size="small" class="field-input" />
            <span class="field-label">注释</span>
            <el-input v-model="row.fieldComment" size="small" class="field-input" />
          </div>

          <div class="field-settings">
            <div class="setting-group">
              <el-checkbox v-model="row.isShowInQuery" :true-value="1" :false-value="0">
                查询
              </el-checkbox>
              <el-select
                v-model="row.queryType"
                :disabled="row.isShowInQuery !== 1"
                size="small"
                placeholder="未启用"
                class="field-select"
              >
                <el-option
                  v-for="(item, key) in queryTypeOptions"
                  :key="key"
                  :label="item.label"
                  :value="item.value"
                  :disabled="isQueryTypeDisabled(row, key)"
                />
              </el-select>
            </div>
            <div class="setting-group">
              <el-checkbox v-model="row.isShowInList" :true-value="1" :false-value="0">
                列表
              </el-checkbox>
            </div>
            <div class="setting-group">
              <el-checkbox v-model="row.isShowInForm" :true-value="1" :false-value="0">
                表单
              </el-checkbox>
              <el-select
                v-model="row.formType"
                :disabled="row.isShowInForm !== 1 && row.isShowInQuery !== 1"
                size="small"
                placeholder="未启用"
                class="field-select"
              >
                <el-option
                  v-for="(item, key) in formTypeOptions"
                  :key="key"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <el-select
                v-if="row.formType === FormTypeEnum.SELECT.value"
                v-model="row.dictType"
                clearable
                size="small"
                placeholder="字典"
                class="field-select"
              >
                <el-option
                  v-for="item in dictOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <div class="field-required">
                <span class="field-label">必填</span>
                <el-switch
                  v-model="row.isRequired"
                  :active-value="1"
                  :inactive-value="0"
                  :disabled="row.isShowInForm !== 1"
                  size="small"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <el-empty v-if="!fieldConfigs.length" description="没有字段" :image-size="80" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { EditPen, List, Rank, Search } from "@element-plus/icons-vue";
import Sortable from "sortablejs";
import type { SortableEvent } from "sortablejs";
import { FormTypeEnum, QueryTypeEnum } from "@/enums/codegen";
import type { GenConfigForm } from "@/api/codegen";
import type { OptionItem } from "@/api/common";

const formData = defineModel<GenConfigForm>({ required: true });

/**
 * 代码生成字段配置步骤
 */
defineProps<{
  loading: boolean;
  loadingText: string;
  dictOptions?: OptionItem[];
}>();

type FieldConfig = NonNullable<GenConfigForm["fieldConfigs"]>[number];

const formTypeOptions: Record<string, OptionItem> = FormTypeEnum;
const queryTypeOptions: Record<string, OptionItem> = QueryTypeEnum;

/**
 * 判断查询方式是否适用于字段类型
 */
function isQueryTypeDisabled(row: FieldConfig, key: string): boolean {
  if (key === "IN") return row.fieldType === "byte[]";
  if (key === "BETWEEN") return row.fieldType === "Boolean" || row.fieldType === "byte[]";
  return false;
}

const listRef = ref<HTMLElement>();
const sortFlag = ref<Sortable | null>(null);

const fieldConfigs = computed(() => formData.value?.fieldConfigs || []);

// 统计数量
const queryCount = computed(() => fieldConfigs.value.filter((f) => f.isShowInQuery === 1).length);
const listCount = computed(() => fieldConfigs.value.filter((f) => f.isShowInList === 1).length);
const formCount = computed(() => fieldConfigs.value.filter((f) => f.isShowInForm === 1).length);

/**
 * 批量设置
 */
function bulkSet(key: "isShowInQuery" | "isShowInList" | "isShowInForm", value: 0 | 1) {
  fieldConfigs.value.forEach((row) => {
    row[key] = value;
  });
}

/**
 * 用 Sortable.js 实现卡片拖拽排序，需要在字段配置步骤显示后调用
 */
function initSort() {
  if (sortFlag.value) return;
  if (!listRef.value) return;
  sortFlag.value = Sortable.create(listRef.value, {
    animation: 150,
    ghostClass: "sortable-ghost",
    handle: ".sortable-handle",
    easing: "cubic-bezier(1, 0, 0, 1)",
    onEnd: (evt: SortableEvent) => {
      const { oldIndex, newIndex } = evt;
      if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return;
      const list = formData.value?.fieldConfigs || [];
      const [item] = list.splice(oldIndex, 1);
      list.splice(newIndex, 0, item);
    },
  });
}

/**
 * 销毁拖拽排序实例
 */
function destroySort() {
  sortFlag.value?.destroy();
  sortFlag.value = null;
}

/**
 * 暴露给父组件
 */
defineExpose({ initSort, destroySort });

onBeforeUnmount(() => {
  destroySort();
});
</script>

<style lang="scss" scoped>
.field-config__bulk-label {
  font-size: 14px;
  color: var(--el-text-color-regular);
}

.field-config__drag {
  color: var(--el-text-color-placeholder);
  cursor: move;

  &:hover {
    color: var(--el-color-primary);
  }
}

.field-config-step {
  .stats-bar {
    display: flex;
    gap: 16px;
    align-items: center;
    padding: 12px 16px;
    margin-bottom: 16px;
    font-size: 13px;
    color: var(--el-text-color-secondary);
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 10px;

    b {
      font-weight: 600;
      color: var(--el-text-color-primary);
    }

    .bulk-actions {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-left: auto;

      :deep(.el-button) {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
    }
  }

  .field-cards {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .field-card {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    padding: 10px 16px;
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 10px;
    transition: border-color 0.2s ease;

    &:hover {
      border-color: var(--el-border-color);
    }

    // AI 改动过的字段：左侧标记 + 淡色底
    &.is-ai {
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);
      box-shadow: inset 3px 0 0 0 var(--el-color-primary);
    }

    // 从 AI 改动明细定位过来：用 outline 描边，不和 is-ai 的 box-shadow 打架
    &.is-located {
      outline: 2px solid var(--el-color-primary-light-5);
      outline-offset: 1px;
      border-color: var(--el-color-primary);
    }

    // 列名与类型固定宽度，保证各字段纵向对齐好扫读
    .field-column {
      flex: none;
      width: 108px;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 14px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      white-space: nowrap;
    }

    .field-meta {
      flex: none;
      width: 150px;
      overflow: hidden;
      text-overflow: ellipsis;
      font-family: var(--el-font-family-mono, monospace);
      font-size: 12px;
      color: var(--el-text-color-secondary);
      white-space: nowrap;
    }

    .field-label {
      font-size: 12px;
      color: var(--el-text-color-secondary);
      white-space: nowrap;
    }

    .field-naming {
      display: flex;
      gap: 8px;
      align-items: center;
      padding-left: 12px;
      border-left: 1px dashed var(--el-border-color-lighter);

      .field-input {
        width: 120px;
      }
    }

    .field-settings {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      align-items: center;
      padding-left: 12px;
      border-left: 1px dashed var(--el-border-color-lighter);

      .setting-group {
        display: flex;
        gap: 8px;
        align-items: center;

        // 查询、列表、表单三组之间用虚线分隔
        & + .setting-group {
          padding-left: 16px;
          border-left: 1px dashed var(--el-border-color-lighter);
        }

        .field-required {
          display: flex;
          gap: 6px;
          align-items: center;
        }
      }

      .field-select {
        width: 118px;
      }
    }
  }
}

.ai-change-line {
  line-height: 1.7;
}

.sortable-ghost {
  background: var(--el-color-primary-light-9) !important;
  border: 1px dashed var(--el-color-primary);
  opacity: 0.5;
}
</style>
