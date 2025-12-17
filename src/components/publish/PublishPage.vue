<template>
  <div class="publish-page-wrapper">
    <div class="page-container">
      <el-card shadow="hover" class="publish-card">
        <template #header>
          <div class="card-header">
            <span class="card-title">发布商品</span>
            <div class="header-actions">
              <el-button 
                type="primary" 
                @click="autoFillWithAI" 
                :loading="autoFilling"
                :disabled="uploadedImages.length === 0"
                size="small"
              >
                <el-icon style="margin-right: 5px;"><MagicStick /></el-icon>
                AI智能填写
              </el-button>
              <el-button 
                @click="checkAIServiceStatus" 
                :loading="checkingStatus"
                size="small"
              >
                <el-icon><Connection /></el-icon>
                检查AI服务
              </el-button>
            </div>
          </div>
        </template>
        
        <!-- AI服务状态提示 -->
        <div v-if="aiServiceStatus" class="status-message" :class="aiServiceStatus.type">
          <el-icon><InfoFilled /></el-icon>
          {{ aiServiceStatus.message }}
        </div>

        <!-- AI识别结果提示 -->
        <div v-if="aiRecognitionResult" class="ai-result-message" :class="aiRecognitionResult.type">
          <el-icon><CircleCheckFilled v-if="aiRecognitionResult.type === 'success'" /></el-icon>
          <el-icon><WarningFilled v-if="aiRecognitionResult.type === 'warning'" /></el-icon>
          <el-icon><CircleCloseFilled v-if="aiRecognitionResult.type === 'error'" /></el-icon>
          {{ aiRecognitionResult.message }}
          <el-button v-if="aiRecognitionResult.canApply" type="text" @click="applyAIRecognitionResult" style="margin-left: 10px;">
            应用识别结果
          </el-button>
        </div>

        <!-- 价格识别结果提示 -->
        <div v-if="priceRecognitionResult" class="price-result-message" :class="priceRecognitionResult.type">
          <el-icon><CircleCheckFilled v-if="priceRecognitionResult.type === 'success'" /></el-icon>
          <el-icon><WarningFilled v-if="priceRecognitionResult.type === 'warning'" /></el-icon>
          <el-icon><CircleCloseFilled v-if="priceRecognitionResult.type === 'error'" /></el-icon>
          {{ priceRecognitionResult.message }}
          <el-button v-if="priceRecognitionResult.canApply" type="text" @click="applyPriceRecognitionResult" style="margin-left: 10px;">
            应用建议价格
          </el-button>
        </div>

        <!-- 图片上传 -->
        <div class="upload-section">
          <h4 class="section-title">
            商品图片 
            <el-tag type="success" size="small">支持AI识别</el-tag>
          </h4>
          <el-upload
            action="#"
            list-type="picture-card"
            :file-list="uploadedImages"
            :before-upload="beforeUpload"
            :on-remove="handleRemove"
            :on-change="handleChange"
            :auto-upload="false"
            multiple
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
          <div class="upload-tips">
            <p>支持 JPG、PNG 格式，单张图片不超过 5MB</p>
            <p class="ai-tip">上传商品图片后，点击上方的"AI智能填写"按钮自动识别商品信息</p>
          </div>
        </div>

        <!-- 商品表单 -->
        <el-form :model="publishForm" label-width="80px" class="product-form">
          <el-form-item label="商品标题" required>
            <el-input 
              v-model="publishForm.title" 
              placeholder="请输入商品标题"
              maxlength="100"
              show-word-limit
            />
          </el-form-item>

          <el-form-item label="商品描述" required>
            <div class="description-container">
              <el-input
                v-model="publishForm.description"
                type="textarea"
                :rows="4"
                placeholder="请输入商品详细描述"
                maxlength="500"
                show-word-limit
              />
              <div class="description-actions">
                <el-button 
                  type="success" 
                  @click="polishDescription" 
                  :loading="polishingDescription"
                  :disabled="!publishForm.description"
                  size="small"
                  class="polish-btn"
                >
                  <el-icon style="margin-right: 5px;"><Edit /></el-icon>
                  AI润色描述
                </el-button>
                <div class="polish-tips">
                  <el-text type="info" size="small">
                    让AI帮你优化描述，让商品更吸引人
                  </el-text>
                </div>
              </div>
            </div>
          </el-form-item>

          <el-form-item label="商品价格" required>
            <div class="price-container">
              <div class="price-input-section">
                <el-input-number
                  v-model="publishForm.price"
                  :min="0.01"
                  :max="99999"
                  :precision="2"
                  controls-position="right"
                  class="price-input"
                />
                <span class="price-unit">元</span>
              </div>
              <div class="price-actions">
                <el-button 
                  type="warning" 
                  @click="recognizePrice" 
                  :loading="recognizingPrice"
                  :disabled="uploadedImages.length === 0"
                  size="small"
                  class="price-recognize-btn"
                >
                  <el-icon style="margin-right: 5px;"><Money /></el-icon>
                  AI识别价格
                </el-button>
                <div class="price-tips">
                  <el-text type="info" size="small">
                    基于商品图片和成色智能推荐合理价格
                  </el-text>
                </div>
              </div>
            </div>
          </el-form-item>

          <el-form-item label="商品分类" required>
            <el-select v-model="publishForm.category_id" placeholder="请选择分类" class="full-width-select">
              <el-option label="图书资料" :value="1" />
              <el-option label="数码产品" :value="2" />
              <el-option label="生活用品" :value="3" />
              <el-option label="服饰鞋包" :value="4" />
              <el-option label="运动器材" :value="5" />
              <el-option label="其他" :value="6" />
            </el-select>
          </el-form-item>

          <el-form-item label="商品成色" required>
            <el-select v-model="publishForm.condition" placeholder="请选择成色" class="full-width-select">
              <el-option label="全新" value="全新" />
              <el-option label="九成新" value="九成新" />
              <el-option label="八成新" value="八成新" />
              <el-option label="七成新" value="七成新" />
              <el-option label="六成新及以下" value="六成新及以下" />
            </el-select>
          </el-form-item>

          <el-form-item>
            <el-button 
              type="primary" 
              @click="handlePublish" 
              :loading="submitting"
              :disabled="uploadedImages.length === 0"
              size="large"
              class="publish-btn"
            >
              {{ submitting ? '发布中...' : '发布商品' }}
            </el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<script>
// 直接导入所有图标，避免依赖问题
import { 
  MagicStick, 
  Connection, 
  InfoFilled, 
  Plus, 
  CircleCheckFilled, 
  WarningFilled, 
  CircleCloseFilled,
  Edit,
  Money
} from '@element-plus/icons-vue'
import { ElMessage, ElNotification } from 'element-plus'

export default {
  name: 'PublishPage',
  components: {
    MagicStick,
    Connection,
    InfoFilled,
    Plus,
    CircleCheckFilled,
    WarningFilled,
    CircleCloseFilled,
    Edit,
    Money
  },
  data() {
    return {
      publishForm: {
        title: '',
        description: '',
        price: 25.00,
        category_id: '',
        condition: '九成新'
      },
      uploadedImages: [],
      autoFilling: false,
      submitting: false,
      checkingStatus: false,
      polishingDescription: false,
      recognizingPrice: false,
      aiServiceStatus: null,
      aiRecognitionResult: null,
      priceRecognitionResult: null,
      lastAIRecognitionData: null,
      lastPriceRecognitionData: null,
      aiService: null
    }
  },
  async mounted() {
    console.log('🚀 发布页面已加载，检查按钮是否显示...');
    await this.initializeAIService();
    this.ensureUserInfo();
    
    // 添加调试信息
    setTimeout(() => {
      console.log('✅ 页面加载完成，AI智能填写按钮应该显示在顶部');
      console.log('📸 上传图片后按钮状态:', this.uploadedImages.length > 0 ? '可用' : '禁用');
    }, 100);
  },
  methods: {
    // 初始化AI服务
    async initializeAIService() {
      try {
        // 动态导入AI服务
        const aiModule = await import('@/services/aiService');
        this.aiService = aiModule.default;
        console.log('✅ AI服务初始化成功');
        
        // 设置默认服务状态
        this.aiServiceStatus = {
          type: 'success',
          message: 'AI智能填写功能已就绪，上传图片后即可使用'
        };
        
      } catch (error) {
        console.error('❌ AI服务初始化失败:', error);
        this.aiServiceStatus = {
          type: 'warning',
          message: 'AI服务初始化失败，使用模拟识别模式'
        };
      }
    },

    // 检查AI服务状态
    async checkAIServiceStatus() {
      this.checkingStatus = true;
      try {
        if (this.aiService) {
          const testResult = await this.aiService.testAIService();
          console.log('AI服务测试结果:', testResult);
          
          if (testResult.available) {
            this.aiServiceStatus = {
              type: 'success',
              message: `${testResult.mode} - ${testResult.message}`
            };
          } else {
            this.aiServiceStatus = {
              type: 'warning',
              message: `${testResult.mode} - ${testResult.message}`
            };
          }
        } else {
          this.aiServiceStatus = {
            type: 'warning',
            message: 'AI服务使用模拟模式，仍可进行智能识别'
          };
        }
      } catch (error) {
        console.error('检查AI服务状态失败:', error);
        this.aiServiceStatus = {
          type: 'warning',
          message: 'AI服务状态检查失败，使用模拟识别模式'
        };
      } finally {
        this.checkingStatus = false;
      }
    },

    // 商品描述润色
    async polishDescription() {
      if (!this.publishForm.description || this.publishForm.description.trim().length === 0) {
        ElMessage.warning('请先填写商品描述');
        return;
      }

      this.polishingDescription = true;
      
      try {
        // 准备商品信息
        const productInfo = {
          title: this.publishForm.title,
          category: this.getCategoryName(this.publishForm.category_id),
          condition: this.publishForm.condition,
          price: this.publishForm.price
        };

        // 调用AI服务进行描述润色
        const polishedDescription = await this.aiService.polishProductDescription(
          this.publishForm.description, 
          productInfo
        );

        // 更新描述
        this.publishForm.description = polishedDescription;
        
        ElMessage.success('描述润色完成！');
        
      } catch (error) {
        console.error('描述润色失败:', error);
        ElMessage.error('描述润色失败，请重试');
      } finally {
        this.polishingDescription = false;
      }
    },

    // 价格智能识别
    async recognizePrice() {
      if (this.uploadedImages.length === 0) {
        ElMessage.warning('请先上传商品图片');
        return;
      }

      this.recognizingPrice = true;
      this.priceRecognitionResult = {
        type: 'info',
        message: '正在分析商品图片，智能识别价格...'
      };

      try {
        // 使用第一张图片进行价格识别
        const imageFile = this.uploadedImages[0].raw || this.uploadedImages[0];
        
        // 准备商品信息
        const productInfo = {
          condition: this.publishForm.condition,
          category: this.getCategoryName(this.publishForm.category_id)
        };

        // 调用AI服务进行价格识别
        const priceResult = await this.aiService.recognizeProductPrice(imageFile, productInfo);
        
        if (priceResult.success) {
          // 保存价格识别结果
          this.lastPriceRecognitionData = priceResult;
          
          // 显示价格识别结果
          this.priceRecognitionResult = {
            type: 'success',
            message: `识别成功！商品: ${priceResult.recognizedProduct}，建议价格: ${priceResult.suggestedPrice}元 (${priceResult.explanation})`,
            canApply: true
          };
          
          ElMessage.success('价格识别完成！');
        } else {
          this.priceRecognitionResult = {
            type: 'warning',
            message: `价格识别完成但可信度较低: ${priceResult.explanation}`,
            canApply: true
          };
          ElMessage.warning('价格识别完成，建议手动确认');
        }
        
      } catch (error) {
        console.error('价格识别失败:', error);
        this.priceRecognitionResult = {
          type: 'error',
          message: '价格识别失败，请手动设置价格'
        };
        ElMessage.error('价格识别失败');
      } finally {
        this.recognizingPrice = false;
      }
    },

    // 应用价格识别结果
    applyPriceRecognitionResult() {
      if (!this.lastPriceRecognitionData) {
        ElMessage.warning('没有可应用的价格识别结果');
        return;
      }

      try {
        const priceResult = this.lastPriceRecognitionData;
        
        // 更新价格
        this.publishForm.price = priceResult.suggestedPrice;
        
        ElMessage.success(`已应用建议价格: ${priceResult.suggestedPrice}元`);
        
        this.priceRecognitionResult.message += ' - 已应用价格';
        this.priceRecognitionResult.canApply = false;
        
      } catch (error) {
        console.error('应用价格结果失败:', error);
        ElMessage.error('应用价格结果失败');
      }
    },

    // 根据分类ID获取分类名称
    getCategoryName(categoryId) {
      const categoryMap = {
        1: '图书资料',
        2: '数码产品',
        3: '生活用品',
        4: '服饰鞋包',
        5: '运动器材',
        6: '其他'
      };
      return categoryMap[categoryId] || '其他';
    },

    ensureUserInfo() {
      const userInfo = this.getUserInfo();
      console.log('当前用户信息:', userInfo);
    },

    // 图片上传处理
    beforeUpload(file) {
      const isJPGOrPNG = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
      const isLt5M = file.size / 1024 / 1024 < 5;

      if (!isJPGOrPNG) {
        ElMessage.error('只能上传 JPG/PNG/WEBP 格式的图片!');
        return false;
      }
      if (!isLt5M) {
        ElMessage.error('图片大小不能超过 5MB!');
        return false;
      }
      return true;
    },

    handleRemove(file, fileList) {
      this.uploadedImages = fileList;
      this.aiRecognitionResult = null;
      this.priceRecognitionResult = null;
      this.lastAIRecognitionData = null;
      this.lastPriceRecognitionData = null;
    },

    handleChange(file, fileList) {
      this.uploadedImages = fileList;
      if (fileList.length > 0) {
        this.aiRecognitionResult = {
          type: 'info',
          message: '图片已上传，点击"AI智能填写"按钮进行识别'
        };
      }
    },

    // AI智能填写功能
    async autoFillWithAI() {
      console.log('🎯 AI智能填写按钮被点击！');
      
      if (this.uploadedImages.length === 0) {
        ElMessage.warning('请先上传商品图片');
        return;
      }

      this.autoFilling = true;
      this.aiRecognitionResult = {
        type: 'info',
        message: '正在识别商品图片，请稍候...'
      };

      try {
        // 使用第一张图片进行识别
        const imageFile = this.uploadedImages[0].raw || this.uploadedImages[0];
        
        let recognitionResult;
        
        // 尝试使用真实AI服务
        if (this.aiService) {
          try {
            recognitionResult = await this.aiService.recognizeProduct(imageFile);
            console.log('AI识别结果:', recognitionResult);
          } catch (aiError) {
            console.error('AI服务识别失败，使用模拟识别:', aiError);
            recognitionResult = await this.smartMockRecognition(imageFile);
          }
        } else {
          recognitionResult = await this.smartMockRecognition(imageFile);
        }
        
        // 保存识别结果
        this.lastAIRecognitionData = recognitionResult;
        
        // 显示识别结果
        const confidencePercent = Math.round(recognitionResult.confidence * 100);
        let message = '';
        let resultType = 'success';
        
        if (recognitionResult.confidenceType === 'high') {
          message = `识别成功！商品: ${recognitionResult.productName} (可信度: ${confidencePercent}%)`;
          resultType = 'success';
        } else if (recognitionResult.confidenceType === 'medium') {
          message = `识别可信度中等。商品: ${recognitionResult.productName} (可信度: ${confidencePercent}%)`;
          resultType = 'warning';
        } else {
          message = `识别可信度较低。可能为: ${recognitionResult.productName} (可信度: ${confidencePercent}%)`;
          resultType = 'warning';
        }
        
        this.aiRecognitionResult = {
          type: resultType,
          message: message,
          canApply: true
        };
        
        // 高可信度时自动应用结果
        if (recognitionResult.confidenceType === 'high') {
          setTimeout(() => {
            this.applyAIRecognitionResult();
          }, 1000);
        }
        
        ElMessage.success('AI识别完成！');
        
      } catch (error) {
        console.error('AI识别失败:', error);
        this.aiRecognitionResult = {
          type: 'error',
          message: '识别失败，请重试或手动填写'
        };
        ElMessage.error('识别失败');
      } finally {
        this.autoFilling = false;
      }
    },

    // 智能模拟识别
    async smartMockRecognition(imageFile) {
      console.log('使用智能模拟识别...');
      
      // 模拟处理时间
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const fileName = imageFile.name ? imageFile.name.toLowerCase() : '';
      
      // 校园常见商品数据库
      const campusProducts = [
        { name: '新视野大学英语', keywords: ['英语', 'english', '新视野'], category: '图书资料', priceRange: { new: 45, used: 25 }, confidence: 0.95 },
        { name: 'C语言程序设计', keywords: ['c语言', '程序设计', '编程'], category: '图书资料', priceRange: { new: 50, used: 30 }, confidence: 0.92 },
        { name: '笔记本电脑', keywords: ['电脑', '笔记本', 'laptop'], category: '数码产品', priceRange: { new: 5999, used: 2999 }, confidence: 0.88 },
        { name: '智能手机', keywords: ['手机', 'iphone', '华为', '小米'], category: '数码产品', priceRange: { new: 2999, used: 1299 }, confidence: 0.85 },
        { name: '无线耳机', keywords: ['耳机', 'airpods', '蓝牙'], category: '数码产品', priceRange: { new: 399, used: 199 }, confidence: 0.82 },
        { name: '篮球', keywords: ['篮球'], category: '运动器材', priceRange: { new: 120, used: 60 }, confidence: 0.80 },
        { name: '运动鞋', keywords: ['运动鞋', '跑鞋', '球鞋'], category: '服饰鞋包', priceRange: { new: 399, used: 199 }, confidence: 0.76 },
        { name: '双肩背包', keywords: ['背包', '书包', '双肩包'], category: '服饰鞋包', priceRange: { new: 199, used: 99 }, confidence: 0.85 },
        { name: '保温杯', keywords: ['水杯', '保温杯', '杯子'], category: '生活用品', priceRange: { new: 89, used: 45 }, confidence: 0.75 },
        { name: '台灯', keywords: ['台灯', '灯'], category: '生活用品', priceRange: { new: 99, used: 49 }, confidence: 0.73 }
      ];

      // 基于文件名的匹配
      for (const product of campusProducts) {
        for (const keyword of product.keywords) {
          if (fileName.includes(keyword)) {
            return {
              productName: product.name,
              confidence: product.confidence,
              confidenceType: this.getConfidenceType(product.confidence),
              category: product.category,
              suggestedPrice: product.priceRange.used,
              isMock: true,
              matchType: 'exact'
            };
          }
        }
      }

      // 随机返回一个常见商品
      const randomProduct = campusProducts[Math.floor(Math.random() * campusProducts.length)];
      return {
        productName: randomProduct.name,
        confidence: randomProduct.confidence * 0.7,
        confidenceType: this.getConfidenceType(randomProduct.confidence * 0.7),
        category: randomProduct.category,
        suggestedPrice: randomProduct.priceRange.used * 0.7,
        isMock: true,
        matchType: 'smart_guess'
      };
    },

    getConfidenceType(confidence) {
      if (confidence >= 0.8) return 'high';
      if (confidence >= 0.5) return 'medium';
      return 'low';
    },

    // 应用AI识别结果
    applyAIRecognitionResult() {
      if (!this.lastAIRecognitionData) {
        ElMessage.warning('没有可应用的识别结果');
        return;
      }

      try {
        const recognition = this.lastAIRecognitionData;
        
        // 生成智能内容
        const title = `${this.publishForm.condition}${recognition.productName}`;
        const description = this.generateDescription(recognition.productName, recognition.category);
        
        // 更新表单
        this.publishForm.title = title;
        this.publishForm.description = description;
        this.publishForm.price = recognition.suggestedPrice || 25.00;
        
        // 设置分类
        const categoryMap = {
          '图书资料': 1,
          '数码产品': 2,
          '生活用品': 3,
          '服饰鞋包': 4,
          '运动器材': 5
        };
        
        if (categoryMap[recognition.category]) {
          this.publishForm.category_id = categoryMap[recognition.category];
        }
        
        ElMessage.success('已应用AI识别结果！');
        
        this.aiRecognitionResult.message += ' - 已自动填充';
        this.aiRecognitionResult.canApply = false;
        
      } catch (error) {
        console.error('应用AI结果失败:', error);
        ElMessage.error('应用识别结果失败');
      }
    },

    // 生成商品描述
    generateDescription(productName, category) {
      const descriptions = {
        '图书资料': `这是一本${this.publishForm.condition}${productName}，内容完整无缺页，笔记清晰，适合学习使用。`,
        '数码产品': `这是一款${this.publishForm.condition}${productName}，功能完好，性能稳定，适合学生党使用。`,
        '运动器材': `这是一个${this.publishForm.condition}${productName}，质量可靠，适合运动锻炼。`,
        '生活用品': `这是一件${this.publishForm.condition}${productName}，实用性强，保养良好。`,
        '服饰鞋包': `这是一件${this.publishForm.condition}${productName}，款式时尚，穿戴舒适。`
      };
      
      return descriptions[category] || `这是一件${this.publishForm.condition}${productName}，商品状况良好，功能正常。`;
    },

    // 发布商品
    async handlePublish() {
      if (this.uploadedImages.length === 0) {
        ElMessage.warning('请至少上传一张商品图片');
        return;
      }

      if (!this.publishForm.title.trim()) {
        ElMessage.warning('请输入商品标题');
        return;
      }

      if (!this.publishForm.description.trim()) {
        ElMessage.warning('请输入商品描述');
        return;
      }

      if (!this.publishForm.category_id) {
        ElMessage.warning('请选择商品分类');
        return;
      }

      this.submitting = true;

      try {
        const userInfo = this.getUserInfo();
        
        if (!userInfo) {
          ElMessage.error('用户未登录，请重新登录');
          this.$router.push('/login');
          return;
        }

        // 使用模拟数据服务
        const mockDataService = await import('@/services/mockDataService');
        
        // 处理图片
        const processedImages = await this.processUploadedImages(this.uploadedImages);

        // 准备发布数据
        const publishData = {
          title: this.publishForm.title,
          description: this.publishForm.description,
          price: this.publishForm.price,
          category_id: parseInt(this.publishForm.category_id),
          condition: this.publishForm.condition,
          images: processedImages,
          seller_id: userInfo.user_id || 4,
          seller_name: userInfo.name || '张泳欣',
          seller_info: {
            id: userInfo.user_id || 4,
            username: userInfo.username || '张泳欣',
            student_id: userInfo.student_id || '2330502158',
            name: userInfo.name || '张泳欣',
            college: userInfo.college || '计算机学院',
            major: userInfo.major || '计算机科学与技术'
          },
          location: '大学城校区',
          view_count: 0,
          favorite_count: 0,
          status: 'active',
          created_at: new Date().toISOString()
        };
        
        const savedProduct = mockDataService.default.addProduct(publishData);
        
        ElMessage.success('商品发布成功！');
        
        ElNotification({
          title: '发布成功',
          message: `商品"${this.publishForm.title}"已发布，可在"我的商品"中查看和管理`,
          type: 'success',
          duration: 5000
        });
        
        // 刷新页面数据
        this.refreshAllPages();
        
        // 重置表单
        this.resetForm();
        
        // 跳转到我的商品页面
        setTimeout(() => {
          this.$router.push('/my-products');
        }, 1500);
        
      } catch (error) {
        console.error('发布失败:', error);
        ElMessage.error('发布失败: ' + error.message);
      } finally {
        this.submitting = false;
      }
    },

    // 处理上传的图片
    async processUploadedImages(uploadedImages) {
      const processedImages = [];
      
      for (const image of uploadedImages) {
        try {
          if (image.raw && image.raw instanceof File) {
            const dataUrl = await this.fileToDataURL(image.raw);
            processedImages.push(dataUrl);
          } else {
            // 使用模拟图片
            const mockDataService = await import('@/services/mockDataService');
            processedImages.push(mockDataService.default.getMockImageUrl(this.publishForm.category_id, 0));
          }
        } catch (error) {
          console.error('处理图片失败:', error);
          const mockDataService = await import('@/services/mockDataService');
          processedImages.push(mockDataService.default.getMockImageUrl(this.publishForm.category_id, 0));
        }
      }
      
      return processedImages;
    },

    // 将文件转换为数据URL
    fileToDataURL(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
      });
    },

    // 刷新所有相关页面
    refreshAllPages() {
      // 触发页面刷新事件
      window.dispatchEvent(new CustomEvent('productPublished'));
      window.dispatchEvent(new CustomEvent('refreshMyProducts'));
    },

    // 获取用户信息
    getUserInfo() {
      try {
        const userStr = localStorage.getItem('userInfo');
        if (userStr) {
          const user = JSON.parse(userStr);
          // 确保有必要的字段
          if (!user.user_id) user.user_id = 4;
          if (!user.name) user.name = user.username || '张泳欣';
          if (!user.student_id) user.student_id = '2330502158';
          return user;
        }
      } catch (e) {
        console.error('获取用户信息失败:', e);
      }
      
      return {
        user_id: 4,
        name: '张泳欣',
        student_id: '2330502158',
        college: '计算机学院',
        major: '计算机科学与技术'
      };
    },

    resetForm() {
      this.publishForm = {
        title: '',
        description: '',
        price: 25.00,
        category_id: '',
        condition: '九成新'
      };
      this.uploadedImages = [];
      this.aiRecognitionResult = null;
      this.priceRecognitionResult = null;
      this.lastAIRecognitionData = null;
      this.lastPriceRecognitionData = null;
    }
  }
}
</script>

<style scoped>
/* 修复导航栏遮挡的关键样式 */
.publish-page-wrapper {
  min-height: calc(100vh - 80px); /* 减去导航栏高度 */
  background-color: #f5f7fa;
  padding: 20px;
  margin-top: 80px; /* 为固定导航栏留出空间 */
  box-sizing: border-box;
  overflow-y: auto;
  position: relative;
}

.page-container {
  max-width: 800px;
  margin: 0 auto;
  min-height: auto;
}

.publish-card {
  margin-bottom: 20px;
  border-radius: 12px;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
}

.card-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.status-message {
  padding: 12px 16px;
  border-radius: 8px;
  margin: 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.status-message.success {
  background: #f0f9ff;
  border: 1px solid #409EFF;
  color: #409EFF;
}

.status-message.warning {
  background: #fdf6ec;
  border: 1px solid #E6A23C;
  color: #E6A23C;
}

.status-message.error {
  background: #fef0f0;
  border: 1px solid #F56C6C;
  color: #F56C6C;
}

.ai-result-message {
  padding: 12px 16px;
  border-radius: 8px;
  margin: 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.ai-result-message.success {
  background: #f0f9ff;
  border: 1px solid #67C23A;
  color: #67C23A;
}

.ai-result-message.warning {
  background: #fdf6ec;
  border: 1px solid #E6A23C;
  color: #E6A23C;
}

.ai-result-message.error {
  background: #fef0f0;
  border: 1px solid #F56C6C;
  color: #F56C6C;
}

.ai-result-message.info {
  background: #f4f4f5;
  border: 1px solid #909399;
  color: #909399;
}

.price-result-message {
  padding: 12px 16px;
  border-radius: 8px;
  margin: 16px 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.price-result-message.success {
  background: #f0f9ff;
  border: 1px solid #E6A23C;
  color: #E6A23C;
}

.price-result-message.warning {
  background: #fdf6ec;
  border: 1px solid #E6A23C;
  color: #E6A23C;
}

.price-result-message.error {
  background: #fef0f0;
  border: 1px solid #F56C6C;
  color: #F56C6C;
}

.upload-section {
  margin: 24px 0;
}

.section-title {
  margin-bottom: 16px;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
}

.upload-tips {
  text-align: center;
  margin-top: 12px;
}

.upload-tips p {
  margin: 4px 0;
  color: #606266;
  font-size: 14px;
}

.upload-tips .ai-tip {
  color: #67C23A;
  font-weight: 500;
}

.product-form {
  margin-top: 24px;
}

/* 描述区域样式 */
.description-container {
  position: relative;
}

.description-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin-top: 8px;
  gap: 4px;
}

.polish-btn {
  width: 120px;
  justify-content: center;
}

.polish-tips {
  margin-top: 2px;
}

/* 价格区域样式 */
.price-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.price-input-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.price-input {
  width: 200px;
}

.price-unit {
  margin-left: 8px;
  color: #606266;
  font-size: 14px;
}

.price-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.price-recognize-btn {
  width: 120px;
  justify-content: center;
}

.price-tips {
  margin-top: 0;
}

/* 发布按钮样式 */
.publish-btn {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 8px;
}

.full-width-select {
  width: 100%;
}

/* 强制按钮样式 */
:deep(.el-button) {
  display: inline-flex !important;
  visibility: visible !important;
  opacity: 1 !important;
}

:deep(.el-button--primary) {
  background-color: #409EFF !important;
  border-color: #409EFF !important;
}

:deep(.el-button--primary:disabled) {
  background-color: #a0cfff !important;
  border-color: #a0cfff !important;
}

:deep(.el-button--success) {
  background-color: #67C23A !important;
  border-color: #67C23A !important;
}

:deep(.el-button--success:disabled) {
  background-color: #b3e19d !important;
  border-color: #b3e19d !important;
}

:deep(.el-button--warning) {
  background-color: #E6A23C !important;
  border-color: #E6A23C !important;
}

:deep(.el-button--warning:disabled) {
  background-color: #f3d19e !important;
  border-color: #f3d19e !important;
}

/* 修复导航栏遮挡问题 */
:deep(.el-main) {
  padding-top: 0 !important; /* 移除之前的padding */
}

:deep(.el-card__header) {
  padding: 16px 20px !important;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

:deep(.el-card__header .card-title) {
  color: white !important;
}

:deep(.el-card__body) {
  padding: 20px !important;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .publish-page-wrapper {
    padding: 15px 10px;
    margin-top: 70px; /* 移动端导航栏可能更小 */
    min-height: calc(100vh - 70px);
  }
  
  .card-header {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
  
  .header-actions {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .header-actions .el-button {
    flex: 1;
    min-width: 140px;
    justify-content: center;
  }
  
  .description-actions {
    align-items: stretch;
  }
  
  .description-actions .el-button {
    width: 100%;
  }
  
  .price-container {
    gap: 16px;
  }
  
  .price-input-section {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .price-input {
    width: 100%;
  }
  
  .price-actions {
    align-items: flex-start;
  }
  
  .price-recognize-btn {
    width: 100%;
  }
}

/* 小屏幕适配 */
@media (max-width: 480px) {
  .publish-page-wrapper {
    padding: 10px 8px;
    margin-top: 60px;
    min-height: calc(100vh - 60px);
  }
  
  .header-actions {
    flex-direction: column;
  }
  
  .header-actions .el-button {
    width: 100%;
  }
}

/* 确保在移动端显示正常 */
:deep(.el-upload--picture-card) {
  width: 100px !important;
  height: 100px !important;
  line-height: 100px !important;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 100px !important;
  height: 100px !important;
}

/* 修复表单元素在移动端的显示 */
:deep(.el-form-item__label) {
  font-weight: 500;
  color: #303133;
}

:deep(.el-input-number) {
  width: 100%;
}

:deep(.el-select) {
  width: 100%;
}

/* 全局滚动修复 */
html, body {
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: auto;
}

#app {
  height: 100%;
  overflow: auto;
}

/* 为固定导航栏添加安全区域 */
@media (max-width: 768px) {
  .publish-page-wrapper {
    padding-bottom: 20px; /* 为移动端底部留出空间 */
  }
}

/* 确保内容在导航栏下方可见 */
.publish-page-wrapper::before {
  content: '';
  display: block;
  height: 1px;
  margin-top: -1px;
}
</style>