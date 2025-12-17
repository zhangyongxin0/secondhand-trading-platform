// 评论服务
import mockDataService from './mockDataService';

class CommentService {
  constructor() {
    this.service = mockDataService;
  }

  // 添加评论
  async addComment(productId, userId, username, content, parentId = null) {
    try {
      console.log('💬 添加评论:', { productId, userId, username, content, parentId });
      
      const product = this.service.getProductById(productId);
      if (!product) {
        throw new Error('商品不存在');
      }
      
      // 确保商品有comments数组
      if (!product.comments) {
        product.comments = [];
      }
      
      // 生成评论ID
      const commentId = product.comments.length > 0 ? 
        Math.max(...product.comments.map(c => c.id)) + 1 : 1;
      
      const comment = {
        id: commentId,
        user_id: userId,
        username: username,
        content: content,
        parent_id: parentId, // 父评论ID，null表示顶级评论
        created_time: new Date().toISOString(),
        replies: [] // 回复列表
      };
      
      if (parentId) {
        // 如果是回复，找到父评论并添加到replies中
        const parentComment = this.findCommentById(product.comments, parentId);
        if (parentComment) {
          if (!parentComment.replies) {
            parentComment.replies = [];
          }
          parentComment.replies.push(comment);
        } else {
          throw new Error('父评论不存在');
        }
      } else {
        // 顶级评论
        product.comments.push(comment);
      }
      
      this.service.saveToStorage();
      console.log('✅ 添加评论成功:', comment);
      return comment;
      
    } catch (error) {
      console.error('❌ 添加评论失败:', error);
      throw error;
    }
  }

  // 递归查找评论
  findCommentById(comments, commentId) {
    for (const comment of comments) {
      if (comment.id === commentId) {
        return comment;
      }
      if (comment.replies && comment.replies.length > 0) {
        const found = this.findCommentById(comment.replies, commentId);
        if (found) return found;
      }
    }
    return null;
  }

  // 获取商品的所有评论（平铺结构，包含回复）
  async getProductComments(productId) {
    try {
      const product = this.service.getProductById(productId);
      if (!product || !product.comments) {
        return [];
      }
      
      // 按时间倒序排列顶级评论
      const sortedComments = [...product.comments].sort(
        (a, b) => new Date(b.created_time) - new Date(a.created_time)
      );
      
      return sortedComments;
    } catch (error) {
      console.error('❌ 获取评论失败:', error);
      throw error;
    }
  }

  // 获取评论统计
  async getCommentStats(productId) {
    try {
      const comments = await this.getProductComments(productId);
      let totalComments = 0;
      let totalReplies = 0;
      
      const countComments = (commentList) => {
        commentList.forEach(comment => {
          totalComments++;
          if (comment.replies && comment.replies.length > 0) {
            totalReplies += comment.replies.length;
            countComments(comment.replies);
          }
        });
      };
      
      countComments(comments);
      
      return {
        total_comments: totalComments,
        total_replies: totalReplies,
        total_interactions: totalComments + totalReplies
      };
    } catch (error) {
      console.error('❌ 获取评论统计失败:', error);
      throw error;
    }
  }

  // 删除评论
  async deleteComment(productId, commentId, userId) {
    try {
      console.log('🗑️ 删除评论:', { productId, commentId, userId });
      
      const product = this.service.getProductById(productId);
      if (!product || !product.comments) {
        throw new Error('商品或评论不存在');
      }
      
      const deleteRecursive = (commentList, commentId, userId) => {
        for (let i = 0; i < commentList.length; i++) {
          const comment = commentList[i];
          
          // 检查是否是目标评论且用户有权限删除
          if (comment.id === commentId) {
            if (comment.user_id !== userId) {
              throw new Error('无权删除此评论');
            }
            commentList.splice(i, 1);
            return true;
          }
          
          // 在回复中查找
          if (comment.replies && comment.replies.length > 0) {
            const deleted = deleteRecursive(comment.replies, commentId, userId);
            if (deleted) return true;
          }
        }
        return false;
      };
      
      const deleted = deleteRecursive(product.comments, commentId, userId);
      if (!deleted) {
        throw new Error('评论不存在');
      }
      
      this.service.saveToStorage();
      console.log('✅ 删除评论成功');
      return true;
      
    } catch (error) {
      console.error('❌ 删除评论失败:', error);
      throw error;
    }
  }

  // 更新评论
  async updateComment(productId, commentId, userId, newContent) {
    try {
      console.log('✏️ 更新评论:', { productId, commentId, userId, newContent });
      
      const product = this.service.getProductById(productId);
      if (!product || !product.comments) {
        throw new Error('商品或评论不存在');
      }
      
      const comment = this.findCommentById(product.comments, commentId);
      if (!comment) {
        throw new Error('评论不存在');
      }
      
      if (comment.user_id !== userId) {
        throw new Error('无权修改此评论');
      }
      
      comment.content = newContent;
      comment.updated_time = new Date().toISOString();
      
      this.service.saveToStorage();
      console.log('✅ 更新评论成功:', comment);
      return comment;
      
    } catch (error) {
      console.error('❌ 更新评论失败:', error);
      throw error;
    }
  }

  // 获取用户的评论历史
  async getUserComments(userId) {
    try {
      const allProducts = this.service.getAllProducts();
      const userComments = [];
      
      allProducts.forEach(product => {
        if (product.comments) {
          const collectUserComments = (commentList, productInfo) => {
            commentList.forEach(comment => {
              if (comment.user_id === userId) {
                userComments.push({
                  ...comment,
                  product_id: product.id,
                  product_title: product.title,
                  product_image: product.images?.[0]
                });
              }
              
              // 递归查找回复
              if (comment.replies && comment.replies.length > 0) {
                collectUserComments(comment.replies, productInfo);
              }
            });
          };
          
          collectUserComments(product.comments, product);
        }
      });
      
      // 按时间倒序排列
      return userComments.sort((a, b) => new Date(b.created_time) - new Date(a.created_time));
      
    } catch (error) {
      console.error('❌ 获取用户评论失败:', error);
      throw error;
    }
  }

  // 验证评论内容
  validateComment(content) {
    const errors = [];
    
    if (!content || content.trim().length === 0) {
      errors.push('评论内容不能为空');
    }
    
    if (content.length > 500) {
      errors.push('评论内容不能超过500个字符');
    }
    
    if (content.trim().length < 2) {
      errors.push('评论内容至少需要2个字符');
    }
    
    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  // 模拟API调用（与实际后端对接时使用）
  async apiAddComment(productId, commentData, userToken) {
    try {
      // 这里可以替换为真实的API调用
      const API_BASE = 'http://localhost:5000/api';
      const response = await fetch(`${API_BASE}/products/${productId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`
        },
        body: JSON.stringify(commentData)
      });

      if (!response.ok) {
        throw new Error(`API请求失败: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API评论失败，使用模拟数据:', error);
      // 失败时回退到模拟数据
      return await this.addComment(
        productId, 
        commentData.user_id, 
        commentData.username, 
        commentData.content, 
        commentData.parent_id
      );
    }
  }
}

// 创建单例实例
export default new CommentService();