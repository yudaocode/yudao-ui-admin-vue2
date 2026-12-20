<template>
  <el-dialog
    :title="title"
    :visible.sync="visible"
    width="500px"
  >
    <el-form
      ref="form"
      :model="form"
      :rules="rules"
      label-width="90px"
    >
      <el-form-item
        label="歌曲名称"
        prop="title"
      >
        <el-input
          v-model="form.title"
          maxlength="100"
          show-word-limit
          clearable
        />
      </el-form-item>
      <el-form-item
        label="封面图片"
        prop="coverUrl"
      >
        <el-input
          v-model="form.coverUrl"
          placeholder="请输入封面地址"
        />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="visible = false">取消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        @click="submit"
      >确定</el-button>
    </span>
  </el-dialog>
</template>
<script>
import { MusicApi } from '@/api/ai/creation/music'
export default {
  name: 'AiMusicEditDialog',
  data() {
    return {
      visible: false,
      loading: false,
      title: '修改歌曲',
      form: { id: undefined, title: '', coverUrl: '' },
      rules: {
        title: [{ required: true, message: '请输入歌曲名称', trigger: 'blur' }],
        coverUrl: [{ required: true, message: '请输入封面地址', trigger: 'blur' }]
      }
    }
  },
  methods: {
    open(music) {
      this.form = { id: music.id, title: music.title || '', coverUrl: music.coverUrl || '' }
      this.visible = true
    },
    submit() {
      this.$refs.form.validate((valid) => {
        if (!valid) return
        this.loading = true
        MusicApi.updateMyMusic({
          id: this.form.id,
          title: this.form.title.trim(),
          coverUrl: this.form.coverUrl
        })
          .then(() => {
            this.$message.success('修改成功')
            this.visible = false
            this.$emit('success')
          })
          .finally(() => {
            this.loading = false
          })
      })
    }
  }
}
</script>
