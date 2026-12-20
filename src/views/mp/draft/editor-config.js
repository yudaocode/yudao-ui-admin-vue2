import { uploadNewsImage } from '@/api/mp/material'

// 正文图片由微信图文接口托管，封面仍使用永久素材
export const createEditorConfig = accountId => ({
  MENU_CONF: {
    uploadImage: {
      maxFileSize: 5 * 1024 * 1024,
      maxNumberOfFiles: 10,
      allowedFileTypes: ['image/*'],
      async customUpload(file, insert) {
        const { data } = await uploadNewsImage(accountId, file)
        insert(data, 'image', data)
      }
    }
  }
})
