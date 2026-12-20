<template>
  <div>
    <div
      class="user-info-head"
      @click="editCropper()"
    ><img
      :src="options.img"
      title="点击上传头像"
      class="img-circle img-lg"
    ></div>
    <el-dialog
      :title="title"
      :visible.sync="open"
      :show-close="!uploading"
      :close-on-click-modal="false"
      :close-on-press-escape="!uploading"
      width="800px"
      append-to-body
      @opened="modalOpened"
      @close="closeDialog()"
    >
      <el-row>
        <el-col
          :xs="24"
          :md="12"
          :style="{height: '350px'}"
        >
          <vue-cropper
            v-if="visible"
            ref="cropper"
            :img="options.img"
            :info="true"
            :auto-crop="options.autoCrop"
            :auto-crop-width="options.autoCropWidth"
            :auto-crop-height="options.autoCropHeight"
            :fixed-box="options.fixedBox"
            @realTime="realTime"
          />
        </el-col>
        <el-col
          :xs="24"
          :md="12"
          :style="{height: '350px'}"
        >
          <div class="avatar-upload-preview">
            <img
              :src="previews.url"
              :style="previews.img"
            >
          </div>
        </el-col>
      </el-row>
      <br>
      <el-row>
        <el-col
          :lg="2"
          :md="2"
        >
          <el-upload
            action="#"
            :http-request="requestUpload"
            :show-file-list="false"
            :before-upload="beforeUpload"
          >
            <el-button size="small">
              选择
              <i class="el-icon-upload el-icon--right" />
            </el-button>
          </el-upload>
        </el-col>
        <el-col
          :lg="{span: 1, offset: 2}"
          :md="2"
        >
          <el-button
            icon="el-icon-plus"
            size="small"
            @click="changeScale(1)"
          />
        </el-col>
        <el-col
          :lg="{span: 1, offset: 1}"
          :md="2"
        >
          <el-button
            icon="el-icon-minus"
            size="small"
            @click="changeScale(-1)"
          />
        </el-col>
        <el-col
          :lg="{span: 1, offset: 1}"
          :md="2"
        >
          <el-button
            icon="el-icon-refresh-left"
            size="small"
            @click="rotateLeft()"
          />
        </el-col>
        <el-col
          :lg="{span: 1, offset: 1}"
          :md="2"
        >
          <el-button
            icon="el-icon-refresh-right"
            size="small"
            @click="rotateRight()"
          />
        </el-col>
        <el-col
          :lg="{span: 2, offset: 6}"
          :md="2"
        >
          <el-button
            type="primary"
            size="small"
            :loading="uploading"
            :disabled="uploading"
            @click="uploadImg()"
          >提 交</el-button>
        </el-col>
      </el-row>
    </el-dialog>
  </div>
</template>

<script>
import store from '@/store'
import { generateUUID } from '@/utils'
import { VueCropper } from 'vue-cropper'
import { updateUserProfile } from '@/api/system/user/profile'
import { updateFile } from '@/api/infra/file'

export default {
  components: { VueCropper },
  props: {
    user: {
      type: Object,
      default: undefined
    }
  },
  data() {
    return {
      // 是否显示弹出层
      open: false,
      // 是否显示cropper
      visible: false,
      uploading: false,
      uploadSequence: 0,
      uploadTimer: null,
      // 弹出层标题
      title: '修改头像',
      options: {
        img: store.getters.avatar, // 裁剪图片的地址
        autoCrop: true, // 是否默认生成截图框
        autoCropWidth: 200, // 默认生成截图框宽度
        autoCropHeight: 200, // 默认生成截图框高度
        fixedBox: true // 固定截图框大小 不允许改变
      },
      previews: {}
    }
  },
  beforeDestroy() {
    this.uploadSequence += 1
    clearTimeout(this.uploadTimer)
    this.uploadTimer = null
  },
  methods: {
    // 编辑头像
    editCropper() {
      this.uploadSequence += 1
      clearTimeout(this.uploadTimer)
      this.uploadTimer = null
      this.uploading = false
      this.open = true
    },
    // 打开弹出层结束时的回调
    modalOpened() {
      this.visible = true
    },
    // 覆盖默认的上传行为
    requestUpload() {
    },
    // 向左旋转
    rotateLeft() {
      this.$refs.cropper.rotateLeft()
    },
    // 向右旋转
    rotateRight() {
      this.$refs.cropper.rotateRight()
    },
    // 图片缩放
    changeScale(num) {
      num = num || 1
      this.$refs.cropper.changeScale(num)
    },
    // 上传预处理
    beforeUpload(file) {
      if (file.type.indexOf('image/') === -1) {
        this.$modal.msgError('文件格式错误，请上传图片类型,如：JPG，PNG后缀的文件。')
      } else {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => {
          this.options.img = reader.result
        }
      }
    },
    // 上传图片
    uploadImg() {
      if (this.uploading) return
      const sequence = ++this.uploadSequence
      this.uploading = true
      const uploadTimer = setTimeout(() => {
        if (sequence !== this.uploadSequence || !this.uploading) return
        this.uploadSequence += 1
        this.uploading = false
        if (this.uploadTimer === uploadTimer) this.uploadTimer = null
        this.$modal.msgError('头像裁剪失败，请重试')
      }, 15000)
      this.uploadTimer = uploadTimer
      try {
        if (!this.$refs.cropper) {
          this.$modal.msgError('头像裁剪器尚未准备好，请稍后重试')
          clearTimeout(this.uploadTimer)
          this.uploadTimer = null
          this.uploading = false
          return
        }
        this.$refs.cropper.getCropBlob(async(data) => {
          try {
            if (sequence !== this.uploadSequence) return
            if (!data) {
              this.$modal.msgError('头像裁剪失败，请重试')
              return
            }
            // 裁剪结果为 Blob，使用唯一文件名避免同名头像相互覆盖
            const suffix = data.type === 'image/jpeg' ? 'jpg' : data.type === 'image/webp' ? 'webp' : 'png'
            const file = new File([data], `avatar_${generateUUID()}.${suffix}`, { type: data.type })
            const response = await updateFile({ file, directory: 'user/avatar' })
            const avatar = response.data

            // 然后更新用户信息
            if (sequence !== this.uploadSequence) return
            await updateUserProfile({ avatar })

            if (sequence !== this.uploadSequence) return
            this.open = false
            store.commit('SET_AVATAR', avatar)
            this.$modal.msgSuccess('修改成功')
            this.visible = false
          } catch (error) {
            if (sequence !== this.uploadSequence) return
            console.error('头像上传失败:', error)
            this.$modal.msgError('头像上传失败，请重试')
          } finally {
            if (this.uploadTimer === uploadTimer) {
              clearTimeout(uploadTimer)
              this.uploadTimer = null
            }
            if (sequence === this.uploadSequence) this.uploading = false
          }
        })
      } catch (error) {
        if (this.uploadTimer === uploadTimer) {
          clearTimeout(uploadTimer)
          this.uploadTimer = null
        }
        console.error('头像裁剪失败:', error)
        this.$modal.msgError('头像上传失败，请重试')
        this.uploading = false
      }
    },
    // 实时预览
    realTime(data) {
      this.previews = data
    },
    // 取消截图，关闭对话框
    closeDialog() {
      this.uploadSequence += 1
      clearTimeout(this.uploadTimer)
      this.uploadTimer = null
      this.uploading = false
      this.options.img = store.getters.avatar
    }
  }
}
</script>
<style scoped lang="scss">
.user-info-head {
  position: relative;
  display: inline-block;
  height: 120px;
}

.user-info-head:hover:after {
  content: '+';
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  color: #eee;
  background: rgba(0, 0, 0, 0.5);
  font-size: 24px;
  font-style: normal;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  cursor: pointer;
  line-height: 110px;
  border-radius: 50%;
}
</style>
