import { FieldPermissionType } from './consts'
export const TABLE_FORM_TYPE = 'tableForm' // 表格表单（tableForm）的类型
export const GROUP_FORM_TYPE = 'group' // 子表单（group）的类型
/** 是否为子表单：表格表单、子表单，值都是对象数组 */
export function isSubForm(rule) {
  return rule?.type === TABLE_FORM_TYPE || rule?.type === GROUP_FORM_TYPE
}
/**
 * 解析子表单的子字段：表格表单在 props.columns[].rule，子表单在 props.rule
 *
 * @param rule 子表单的生成规则
 * @return 子字段；表格表单的 title 优先使用列名
 */
export function parseSubFormFields(rule) {
  const fields = []
  if (rule.type === TABLE_FORM_TYPE) {
    rule.props?.columns?.forEach((column) => {
      collectFieldRules(column.rule).forEach((item) => {
        fields.push({
          field: item.field,
          title: column.label || item.title || item.field,
          rule: item
        })
      })
    })
  } else if (rule.type === GROUP_FORM_TYPE) {
    collectFieldRules(rule.props?.rule).forEach((item) => {
      fields.push({ field: item.field, title: item.title || item.field, rule: item })
    })
  }
  return fields
}
/** 收集组件规则中的字段：递归布局组件，不进入字段组件内部 */
export function collectFieldRules(rules, fieldRules = []) {
  rules?.forEach((rule) => {
    if (!rule || typeof rule !== 'object') {
      return
    }
    if (rule.field) {
      fieldRules.push(rule)
    } else {
      collectFieldRules(rule.children, fieldRules)
    }
  })
  return fieldRules
}
/** 子表单子字段的权限标识：子表单字段.子字段，区分不同子表单中的同名字段 */
export const getSubFieldPermissionField = (subFormField, field) => {
  return `${subFormField}.${field}`
}
/** 子字段不能选择比子表单更高的权限 */
export function isPermissionDisabled(fields, field, permission) {
  if (!field.includes('.')) return false
  const parent = fields.find(item => item.field === field.split('.')[0])
  return getSubFieldPermission(parent?.permission, permission) !== permission
}

/** 降低子表单权限时，超出上限的子字段恢复继承 */
export function normalizeFieldPermissions(fields) {
  fields.forEach(item => {
    if (item.permission && isPermissionDisabled(fields, item.field, item.permission)) {
      item.permission = ''
    }
  })
}

/** 是否为子表单子字段的权限标识 */
export const isSubFieldPermissionField = (field) => {
  return field.includes('.')
}
/**
 * 获得子表单子字段的实际权限：未单独设置时继承子表单，子表单的权限是上限
 *
 * @param subFormPermission 子表单的权限
 * @param permission 子字段的权限，未单独设置时为空
 */
export const getSubFieldPermission = (subFormPermission, permission) => {
  if (subFormPermission === FieldPermissionType.NONE) {
    return FieldPermissionType.NONE
  }
  if (subFormPermission === FieldPermissionType.READ && permission === FieldPermissionType.WRITE) {
    return FieldPermissionType.READ
  }
  return permission || subFormPermission
}
/** 表单规则中，是否包含子表单 */
export const hasSubForm = (rules) => {
  return rules.some((rule) => isSubForm(rule) || (Array.isArray(rule?.children) && hasSubForm(rule.children)))
}
/**
 * 将子表单的子字段权限写入表单规则。需要在 form-create 渲染前调用，新增的行沿用同一份规则
 *
 * 1. 只读：禁用，并去掉校验，避免阻断提交
 * 2. 隐藏：组件隐藏，但仍保留在每一行中，避免提交、删行时丢失或错位已有的值
 * 3. 子字段都隐藏时，隐藏整个子表单
 *
 * @param rules 表单规则
 * @param fieldsPermission 表单字段权限
 */
export const applySubFormsPermission = (rules, fieldsPermission) => {
  if (!fieldsPermission) {
    return
  }
  rules.forEach((rule) => {
    if (isSubForm(rule) && rule.field) {
      applySubFormPermission(rule, fieldsPermission)
    }
    if (Array.isArray(rule?.children)) {
      applySubFormsPermission(rule.children, fieldsPermission)
    }
  })
}
/** 按字段权限设置单个子表单的子字段 */
const applySubFormPermission = (rule, fieldsPermission) => {
  const subFormPermission = fieldsPermission[rule.field]
  const subFields = parseSubFormFields(rule)
  // 子表单隐藏时，由表单字段权限隐藏整个子表单；没有子字段时（如表格表单未配置列），无需处理
  if (subFormPermission === FieldPermissionType.NONE || subFields.length === 0) {
    return
  }
  let hiddenCount = 0
  subFields.forEach(({ field, rule: item }) => {
    const permission = getSubFieldPermission(
      subFormPermission,
      fieldsPermission[getSubFieldPermissionField(rule.field, field)]
    )
    if (permission === FieldPermissionType.READ) {
      item.props = { ...item.props, disabled: true }
    } else if (permission === FieldPermissionType.NONE) {
      item.hidden = true
      hiddenCount++
    }
    if (permission === FieldPermissionType.READ || permission === FieldPermissionType.NONE) {
      item.$required = false
      item.validate = []
    }
  })
  if (hiddenCount > 0 && hiddenCount === subFields.length) {
    rule.hidden = true
    return
  }
  if (rule.type === TABLE_FORM_TYPE) {
    updateTableFormColumns(rule)
  }
}
/**
 * 表格表单：字段都隐藏的列移出表头，字段放到首列中隐藏保留；字段都不可编辑的列，去掉表头必填标记
 */
const updateTableFormColumns = (rule) => {
  const hiddenRules = []
  const columns = rule.props.columns.filter((column) => {
    const items = collectFieldRules(column.rule)
    if (items.length === 0) {
      return true
    }
    if (items.every((item) => item.hidden)) {
      hiddenRules.push(...items)
      return false
    }
    if (items.every((item) => item.hidden || item.props?.disabled)) {
      column.required = false
    }
    return true
  })
  if (hiddenRules.length > 0 && columns.length > 0) {
    columns[0].rule = [...(columns[0].rule ?? []), ...hiddenRules]
    rule.props.columns = columns
  }
}

// 只在权限面板展开子字段，条件、候选人等选择器仍然只使用顶层字段
export function expandPermissionFields(fields, rawFields) {
  const rules = []
  for (const raw of rawFields || []) {
    try {
      rules.push(typeof raw === 'string' ? JSON.parse(raw) : raw)
    } catch {
      // 跳过无法解析的历史字段
    }
  }
  const parents = collectFieldRules(rules).filter(isSubForm)
  return fields.flatMap(item => {
    const parent = parents.find(rule => rule.field === item.field)
    if (!parent) return [item]
    return [item, ...parseSubFormFields(parent).map(child => ({
      field: getSubFieldPermissionField(item.field, child.field),
      title: item.title + '.' + child.title
    }))]
  })
}
