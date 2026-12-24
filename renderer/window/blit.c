/* put things on a picture, fast. src is premultiplied rgba, dst is rgb. */
#include <stdint.h>
#include <math.h>
#define CLIP int x0=x<cx0?cx0-x:0,y0=y<cy0?cy0-y:0,x1=x+w>cx1?cx1-x:w,y1=y+h>cy1?cy1-y:h; if(x1<=x0||y1<=y0)return;
void blit(uint8_t*d,int W,const uint8_t*s,int w,int h,int x,int y,int op,int tr,int tg,int tb,int cx0,int cy0,int cx1,int cy1){
  CLIP const int t[3]={tr*op,tg*op,tb*op};
  for(int j=y0;j<y1;j++){const uint8_t*p=s+(j*w+x0)*4;uint8_t*q=d+((y+j)*W+x+x0)*3;
    for(int i=x0;i<x1;i++,p+=4,q+=3){int a=p[3];if(!a&&!(p[0]|p[1]|p[2]))continue;int k=65280-a*op;
      for(int c=0;c<3;c++){int v=((p[c]*t[c])>>16)+((q[c]*k+32640)/65280);q[c]=v>255?255:v;}}}}
/* light: only ever adds */
void glow(uint8_t*d,int W,const uint8_t*s,int w,int h,int x,int y,int op,int cx0,int cy0,int cx1,int cy1){
  CLIP for(int j=y0;j<y1;j++){const uint8_t*p=s+(j*w+x0)*3;uint8_t*q=d+((y+j)*W+x+x0)*3;int n=(x1-x0)*3;
    for(int i=0;i<n;i++){int v=q[i]+((p[i]*op)>>8);q[i]=v>255?255:v;}}}
/* soft flat bars: x,y,w,h,alpha each. for the light on the water */
void bars(uint8_t*d,int W,const float*b,int n,int r,int g,int bl,int cx0,int cy0,int cx1,int cy1){
  for(int k=0;k<n;k++,b+=5){float X0=b[0],X1=b[0]+b[2],Y0=b[1],Y1=b[1]+b[3],A=b[4];if(A<=0.004f)continue;
    int ya=(int)floorf(Y0),yb=(int)ceilf(Y1),xa=(int)floorf(X0),xb=(int)ceilf(X1);if(ya<cy0)ya=cy0;if(yb>cy1)yb=cy1;if(xa<cx0)xa=cx0;if(xb>cx1)xb=cx1;
    for(int y=ya;y<yb;y++){float cy=fminf(Y1,y+1)-fmaxf(Y0,y);uint8_t*q=d+(y*W+xa)*3;
      for(int x=xa;x<xb;x++,q+=3){float c=A*cy*(fminf(X1,x+1)-fmaxf(X0,x));if(c<=0)continue;
        q[0]+=(r-q[0])*c;q[1]+=(g-q[1])*c;q[2]+=(bl-q[2])*c;}}}}
