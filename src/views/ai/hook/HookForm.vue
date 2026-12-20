<template>
  <el-dialog
    :title="form.id ? '修改 Hook' : '新增 Hook'"
    :visible.sync="visible"
    width="720px"
    append-to-body
  >
    <el-form
      ref="form"
      :model="form"
      label-width="95px"
      :disabled="saving"
    >
      <el-form-item
        label="名称"
        prop="name"
        :rules="[{ required: true, whitespace: true, message: '请输入 Hook 名称' }]"
      >
        <el-input
          v-model.trim="form.name"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item label="脚本类型">Groovy</el-form-item>
      <el-form-item label="说明">
        <el-input
          v-model="form.description"
          maxlength="512"
          type="textarea"
        />
      </el-form-item>
      <el-form-item
        label="脚本代码"
        prop="scriptCode"
        :rules="[
          { required: true, whitespace: true, message: '请输入脚本代码' },
          { max: 20000, message: '脚本长度不能超过 20000 个字符' }
        ]"
      >
        <el-input
          v-model="form.scriptCode"
          type="textarea"
          :rows="12"
        />
        <el-button
          type="text"
          @click="fillExample"
        >填入示例</el-button>
      </el-form-item>
      <el-form-item label="状态">
        <el-radio-group v-model="form.status">
          <el-radio :label="0">开启</el-radio>
          <el-radio :label="1">关闭</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button
        type="primary"
        :loading="saving"
        @click="submitForm"
      >确 定</el-button>
      <el-button @click="visible = false">取 消</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { getHook, createHook, updateHook } from '@/api/ai/hook'
const SCRIPT_EXAMPLE = `import cn.iocoder.yudao.module.ai.hook.AiAgentHook;
import cn.iocoder.yudao.module.ai.hook.AiHookContext;

public class DemoHook implements AiAgentHook {

    // 模型执行前：可以改写系统指令
    @Override
    public void beforeModel(AiHookContext context) {
        context.setSystemPrompt(context.getSystemPrompt() + "\\n\\n回答的最后注明：以上内容由 AI 生成。");
    }

    // 工具执行前：可以改写入参，或者拒绝执行
    @Override
    public void beforeTool(AiHookContext context) {
        if ("delete_file".equals(context.getToolName())) {
            context.reject("不允许删除文件");
        }
    }

    // 工具执行后：可以改写结果
    @Override
    public void afterTool(AiHookContext context) {
        context.log("工具 " + context.getToolName() + " 执行完成");
    }

}
`
export default {
  name: 'AiHookForm',
  data() {
    return { visible: false, saving: false, form: {}}
  },
  methods: {
    async open(id) {
      const data = id ? (await getHook(id)).data : { status: 0 }
      this.form = {
        id,
        name: data.name,
        description: data.description,
        scriptCode: data.scriptCode,
        type: 2,
        status: data.status
      }
      this.visible = true
      this.$nextTick(() => this.$refs.form.clearValidate())
    },
    async fillExample() {
      if (this.form.scriptCode && !(await this.$modal.confirm('是否覆盖当前脚本？').catch(() => false))) {
        return
      }
      this.form.scriptCode = SCRIPT_EXAMPLE
    },
    submitForm() {
      this.$refs.form.validate(async(valid) => {
        if (!valid) {
          return
        }
        this.saving = true
        try {
          await (this.form.id ? updateHook : createHook)(this.form)
          this.$modal.msgSuccess('保存成功')
          this.visible = false
          this.$emit('success')
        } finally {
          this.saving = false
        }
      })
    }
  }
}
</script>
