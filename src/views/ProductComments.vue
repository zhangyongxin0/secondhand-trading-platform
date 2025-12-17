<template>
  <div class="product-comments">
    <!-- 评论头部 -->
    <div class="comments-header">
      <h3 class="comments-title">商品评论</h3>
      <div class="comments-stats">
        <span class="comment-count">共 {{ commentStats.total_interactions || 0 }} 条评论</span>
      </div>
    </div>

    <!-- 发表评论 -->
    <div class="comment-form-container" v-if="isLoggedIn">
      <div class="comment-form">
        <el-input
          v-model="newComment"
          type="textarea"
          :rows="3"
          placeholder="写下你的评论..."
          maxlength="500"
          show-word-limit
          resize="none"
        ></el-input>
        <div class="comment-actions">
          <el-button 
            type="primary" 
            :loading="submitting"
            @click="handleSubmitComment"
            :disabled="!newComment.trim()"
          >
            发表评论
          </el-button>
        </div>
      </div>
    </div>
    <div v-else class="login-prompt">
      <el-button type="text" @click="$router.push('/login')">
        登录后即可发表评论
      </el-button>
    </div>

    <!-- 评论列表 -->
    <div class="comments-list" v-if="comments.length > 0">
      <div 
        v-for="comment in comments" 
        :key="comment.id" 
        class="comment-item"
        :class="{ 'reply-comment': comment.parent_id }"
      >
        <!-- 评论内容 -->
        <div class="comment-main">
          <div class="comment-avatar">
            <el-avatar :size="32" :src="getUserAvatar(comment.user_id)">
              {{ comment.username.charAt(0) }}
            </el-avatar>
          </div>
          <div class="comment-content">
            <div class="comment-header">
              <span class="comment-username">{{ comment.username }}</span>
              <span class="comment-time">{{ formatTime(comment.created_time) }}</span>
            </div>
            <div class="comment-text">{{ comment.content }}</div>
            <div class="comment-actions">
              <el-button 
                type="text" 
                size="small" 
                @click="toggleReply(comment.id)"
                v-if="isLoggedIn"
              >
                回复
              </el-button>
              <el-button 
                type="text" 
                size="small" 
                @click="handleDeleteComment(comment.id)"
                v-if="canDeleteComment(comment)"
                class="delete-btn"
              >
                删除
              </el-button>
            </div>

            <!-- 回复表单 -->
            <div class="reply-form" v-if="replyingTo === comment.id">
              <el-input
                v-model="replyContents[comment.id]"
                type="textarea"
                :rows="2"
                placeholder="写下你的回复..."
                maxlength="300"
                show-word-limit
                resize="none"
              ></el-input>
              <div class="reply-actions">
                <el-button size="small" @click="cancelReply">取消</el-button>
                <el-button 
                  type="primary" 
                  size="small" 
                  :loading="submittingReply"
                  @click="handleSubmitReply(comment.id)"
                  :disabled="!replyContents[comment.id]?.trim()"
                >
                  回复
                </el-button>
              </div>
            </div>

            <!-- 回复列表 -->
            <div class="replies-list" v-if="comment.replies && comment.replies.length > 0">
              <div 
                v-for="reply in comment.replies" 
                :key="reply.id" 
                class="reply-item"
              >
                <div class="reply-avatar">
                  <el-avatar :size="24" :src="getUserAvatar(reply.user_id)">
                    {{ reply.username.charAt(0) }}
                  </el-avatar>
                </div>
                <div class="reply-content">
                  <div class="reply-header">
                    <span class="reply-username">{{ reply.username }}</span>
                    <span class="reply-time">{{ formatTime(reply.created_time) }}</span>
                  </div>
                  <div class="reply-text">{{ reply.content }}</div>
                  <div class="reply-actions">
                    <el-button 
                      type="text" 
                      size="mini" 
                      @click="handleDeleteComment(reply.id)"
                      v-if="canDeleteComment(reply)"
                      class="delete-btn"
                    >
                      删除
                    </el-button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-comments" v-else>
      <el-empty description="暂无评论，快来发表第一条评论吧！">
        <el-button 
          type="primary" 
          @click="focusCommentInput"
          v-if="isLoggedIn"
        >
          发表评论
        </el-button>
      </el-empty>
    </div>

    <!-- 加载更多 -->
    <div class="load-more" v-if="hasMoreComments">
      <el-button 
        type="text" 
        :loading="loading"
        @click="loadMoreComments"
      >
        加载更多评论
      </el-button>
    </div>
  </div>
</template>

<script>
import ProductService from '@/services/ProductService';

export default {
  name: 'ProductComments',
  props: {
    productId: {
      type: [String, Number],
      required: true
    },
    currentUser: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      comments: [],
      newComment: '',
      replyingTo: null,
      replyContents: {},
      submitting: false,
      submittingReply: false,
      loading: false,
      hasMoreComments: false,
      commentStats: {
        total_comments: 0,
        total_replies: 0,
        total_interactions: 0
      }
    };
  },
  computed: {
    isLoggedIn() {
      return !!this.currentUser;
    },
    userId() {
      return this.currentUser?.user_id || this.currentUser?.id;
    },
    username() {
      return this.currentUser?.name || this.currentUser?.username || '用户';
    }
  },
  watch: {
    productId: {
      immediate: true,
      handler(newVal) {
        if (newVal) {
          this.loadComments();
          this.loadCommentStats();
        }
      }
    }
  },
  methods: {
    // 加载评论
    async loadComments() {
      try {
        this.loading = true;
        const comments = await ProductService.getProductComments(this.productId);
        this.comments = comments;
      } catch (error) {
        console.error('加载评论失败:', error);
        this.$message.error('加载评论失败');
      } finally {
        this.loading = false;
      }
    },

    // 加载评论统计
    async loadCommentStats() {
      try {
        const stats = await ProductService.getCommentStats(this.productId);
        this.commentStats = stats;
      } catch (error) {
        console.error('加载评论统计失败:', error);
      }
    },

    // 提交评论
    async handleSubmitComment() {
      const validation = ProductService.validateComment(this.newComment);
      if (!validation.valid) {
        this.$message.warning(validation.errors[0]);
        return;
      }

      try {
        this.submitting = true;
        await ProductService.addComment(
          this.productId,
          this.userId,
          this.username,
          this.newComment.trim()
        );
        
        this.$message.success('评论发表成功');
        this.newComment = '';
        await this.loadComments();
        await this.loadCommentStats();
        
        // 触发评论更新事件
        this.$emit('comment-added');
      } catch (error) {
        console.error('发表评论失败:', error);
        this.$message.error('发表评论失败');
      } finally {
        this.submitting = false;
      }
    },

    // 提交回复
    async handleSubmitReply(parentCommentId) {
      const replyContent = this.replyContents[parentCommentId];
      if (!replyContent?.trim()) {
        return;
      }

      try {
        this.submittingReply = true;
        await ProductService.addComment(
          this.productId,
          this.userId,
          this.username,
          replyContent.trim(),
          parentCommentId
        );
        
        this.$message.success('回复成功');
        this.cancelReply();
        await this.loadComments();
        await this.loadCommentStats();
        
        // 触发评论更新事件
        this.$emit('comment-added');
      } catch (error) {
        console.error('回复失败:', error);
        this.$message.error('回复失败');
      } finally {
        this.submittingReply = false;
      }
    },

    // 删除评论
    async handleDeleteComment(commentId) {
      try {
        await this.$confirm('确定要删除这条评论吗？', '提示', {
          type: 'warning'
        });
        
        await ProductService.deleteComment(this.productId, commentId, this.userId);
        this.$message.success('删除成功');
        await this.loadComments();
        await this.loadCommentStats();
        
        // 触发评论更新事件
        this.$emit('comment-deleted');
      } catch (error) {
        if (error !== 'cancel') {
          console.error('删除评论失败:', error);
          this.$message.error('删除评论失败');
        }
      }
    },

    // 切换回复表单
    toggleReply(commentId) {
      if (this.replyingTo === commentId) {
        this.cancelReply();
      } else {
        this.replyingTo = commentId;
        this.$set(this.replyContents, commentId, '');
      }
    },

    // 取消回复
    cancelReply() {
      this.replyingTo = null;
      this.replyContents = {};
    },

    // 检查是否可以删除评论
    canDeleteComment(comment) {
      return this.isLoggedIn && (
        comment.user_id === this.userId || 
        this.currentUser?.role === 'admin'
      );
    },

    // 获取用户头像
    getUserAvatar(userId) {
      // 这里可以根据用户ID返回对应的头像URL
      return '';
    },

    // 格式化时间
    formatTime(timeString) {
      const time = new Date(timeString);
      const now = new Date();
      const diff = now - time;
      
      // 1分钟内
      if (diff < 60000) {
        return '刚刚';
      }
      
      // 1小时内
      if (diff < 3600000) {
        return `${Math.floor(diff / 60000)}分钟前`;
      }
      
      // 1天内
      if (diff < 86400000) {
        return `${Math.floor(diff / 3600000)}小时前`;
      }
      
      // 1周内
      if (diff < 604800000) {
        return `${Math.floor(diff / 86400000)}天前`;
      }
      
      // 显示具体日期
      return time.toLocaleDateString();
    },

    // 聚焦评论输入框
    focusCommentInput() {
      // 可以在这里添加聚焦评论输入框的逻辑
      this.$message.info('请在上方输入评论内容');
    },

    // 加载更多评论
    async loadMoreComments() {
      // 这里可以实现分页加载更多评论的逻辑
      this.$message.info('加载更多功能开发中');
    }
  }
};
</script>

<style scoped>
.product-comments {
  margin-top: 24px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.comments-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.comments-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.comment-count {
  color: #666;
  font-size: 14px;
}

.comment-form-container {
  margin-bottom: 24px;
}

.login-prompt {
  text-align: center;
  padding: 20px;
  color: #666;
}

.comment-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

.comment-item {
  padding: 16px 0;
  border-bottom: 1px solid #f5f5f5;
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-main {
  display: flex;
  gap: 12px;
}

.comment-avatar {
  flex-shrink: 0;
}

.comment-content {
  flex: 1;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.comment-username {
  font-weight: 500;
  color: #333;
}

.comment-time {
  font-size: 12px;
  color: #999;
}

.comment-text {
  line-height: 1.5;
  color: #333;
  margin-bottom: 8px;
}

.comment-actions {
  display: flex;
  gap: 16px;
}

.delete-btn {
  color: #f56c6c;
}

.delete-btn:hover {
  color: #f78989;
}

.reply-form {
  margin-top: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 4px;
}

.reply-actions {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.replies-list {
  margin-top: 12px;
  padding-left: 12px;
  border-left: 2px solid #e8e8e8;
}

.reply-item {
  display: flex;
  gap: 8px;
  padding: 8px 0;
}

.reply-item:not(:last-child) {
  border-bottom: 1px solid #f0f0f0;
}

.reply-avatar {
  flex-shrink: 0;
}

.reply-content {
  flex: 1;
}

.reply-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.reply-username {
  font-size: 13px;
  font-weight: 500;
  color: #333;
}

.reply-time {
  font-size: 11px;
  color: #999;
}

.reply-text {
  font-size: 13px;
  line-height: 1.4;
  color: #666;
}

.empty-comments {
  padding: 40px 0;
}

.load-more {
  text-align: center;
  padding: 16px 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .product-comments {
    padding: 16px;
    margin-top: 16px;
  }
  
  .comments-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .comment-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
  
  .comment-actions {
    flex-wrap: wrap;
    gap: 8px;
  }
}
</style>